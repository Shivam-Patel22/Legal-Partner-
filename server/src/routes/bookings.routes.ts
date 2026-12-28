import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import mongoose from 'mongoose';
import crypto from 'node:crypto';
import { BookingModel, QuotationModel, BookingStatus } from '../models/booking.model.js';
import { ServiceListingModel } from '../models/serviceListing.model.js';
import { CompanyModel } from '../models/company.model.js';
import { ConversationModel } from '../models/conversation.model.js';
import { NotificationModel } from '../models/notification.model.js';
import { InvoiceModel, PaymentModel } from '../models/billing.model.js';
import { AuditLogModel } from '../models/auditLog.model.js';
import { UserModel } from '../models/user.model.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { notifyAdmins } from '../services/adminNotification.service.js';
import { AppError } from '../middleware/errorHandler.js';

export const bookingsRouter = Router();

const CUSTOMER_ROLES = ['CUSTOMER', 'CANDIDATE', 'SUPER_ADMIN', 'PLATFORM_ADMIN'];
const PROVIDER_ROLES = ['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER', 'FIRM_USER', 'SUPER_ADMIN', 'PLATFORM_ADMIN'];

const ALLOWED_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['UNDER_REVIEW', 'QUOTATION_SENT', 'ACCEPTED', 'ADDITIONAL_INFO_REQUIRED', 'REJECTED', 'CANCELLED'],
  UNDER_REVIEW: ['QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL', 'ACCEPTED', 'ADDITIONAL_INFO_REQUIRED', 'REJECTED', 'CANCELLED'],
  QUOTATION_SENT: ['AWAITING_CUSTOMER_APPROVAL', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
  AWAITING_CUSTOMER_APPROVAL: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['IN_PROGRESS', 'ADDITIONAL_INFO_REQUIRED', 'COMPLETED', 'CANCELLED'],
  IN_PROGRESS: ['ADDITIONAL_INFO_REQUIRED', 'COMPLETED', 'CANCELLED'],
  ADDITIONAL_INFO_REQUIRED: ['UNDER_REVIEW', 'IN_PROGRESS', 'QUOTATION_SENT', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
};

async function resolveProviderCompanyId(user: Express.Request['user']): Promise<string | null> {
  if (!user) return null;
  if (user.companyId && mongoose.Types.ObjectId.isValid(user.companyId)) {
    return user.companyId;
  }
  if (mongoose.Types.ObjectId.isValid(user.id)) {
    const comp = await CompanyModel.findOne({ ownerId: user.id }).select('_id').lean();
    if (comp) return String(comp._id);
  }
  return null;
}

function isAdminRole(role: string): boolean {
  return role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN';
}

// POST /api/v1/bookings - Customer creates a booking or quotation request
bookingsRouter.post(
  '/',
  authenticate,
  requireRole(CUSTOMER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const schema = z.object({
        serviceId: z.string(),
        requirementsSummary: z.string().trim().max(4000).optional().default(''),
        customerDetails: z.record(z.unknown()).optional(),
        documentIds: z.array(z.string()).default([]),
        requestType: z.enum(['BOOKING', 'QUOTATION']).optional(),
        idempotencyKey: z.string().trim().min(8).max(128).optional(),
      });

      const headerIdempotencyKey = req.get('Idempotency-Key')?.trim();
      const parsed = schema.safeParse({
        ...req.body,
        idempotencyKey: req.body?.idempotencyKey ?? (headerIdempotencyKey || undefined),
      });
      if (!parsed.success || !mongoose.Types.ObjectId.isValid(parsed.data.serviceId)) {
        return next(new AppError('Invalid booking request', 400, 'VALIDATION_ERROR', parsed.success ? undefined : parsed.error.flatten()));
      }

      const idempotencyKey = parsed.data.idempotencyKey;
      if (idempotencyKey) {
        const existingBooking = await BookingModel.findOne({
          customerId: new mongoose.Types.ObjectId(req.user!.id),
          idempotencyKey,
        }).lean();
        if (existingBooking) {
          return res.status(200).json({ success: true, data: existingBooking, duplicate: true });
        }
      }

      const service = await ServiceListingModel.findById(parsed.data.serviceId)
        .select('_id companyId title status pricingModel price currency')
        .lean();
      if (!service || service.status !== 'ACTIVE') {
        return next(new AppError('Service is not available for booking', 404, 'SERVICE_UNAVAILABLE'));
      }

      const company = await CompanyModel.findById(service.companyId)
        .select('_id ownerId verificationStatus isActive')
        .lean();
      if (!company || company.verificationStatus !== 'VERIFIED' || !company.isActive) {
        return next(new AppError('Service provider is not currently active', 400, 'PROVIDER_UNAVAILABLE'));
      }

      const ownerUser = await UserModel.findById(company.ownerId).select('fullName email role').lean();

      const bookingCode = `LP-BK-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
      const validDocIds = parsed.data.documentIds
        .filter((id) => mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      const isFixedDirect = service.pricingModel === 'FIXED' && parsed.data.requestType !== 'QUOTATION';

      const normalizedRequirements =
        parsed.data.requirementsSummary.trim() ||
        (validDocIds.length > 0 ? 'Supporting documents attached.' : 'No additional requirements provided.');

      let booking;
      try {
        booking = await BookingModel.create({
          bookingCode,
          customerId: new mongoose.Types.ObjectId(req.user!.id),
          companyId: company._id,
          serviceId: service._id,
          pricingModel: service.pricingModel,
          agreedPrice: isFixedDirect ? service.price : undefined,
          currency: service.currency,
          status: 'PENDING',
          requirementsSummary: normalizedRequirements,
          customerDetails: parsed.data.customerDetails,
          documentIds: validDocIds,
          ...(idempotencyKey ? { idempotencyKey } : {}),
          statusHistory: [
            {
              status: 'PENDING',
              changedBy: new mongoose.Types.ObjectId(req.user!.id),
              changedByRole: req.user!.role,
              note: isFixedDirect ? 'Fixed-price booking submitted' : 'Custom quotation request submitted',
              changedAt: new Date(),
            },
          ],
        });
      } catch (createErr: unknown) {
        const mongoErr = createErr as { code?: number };
        if (idempotencyKey && mongoErr?.code === 11000) {
          const existingBooking = await BookingModel.findOne({
            customerId: new mongoose.Types.ObjectId(req.user!.id),
            idempotencyKey,
          }).lean();
          if (existingBooking) {
            return res.status(200).json({ success: true, data: existingBooking, duplicate: true });
          }
        }
        throw createErr;
      }

      try {
        await notifyAdmins({
          category: 'REQUEST',
          priority: 'INFO',
          title: 'New Service Request Created',
          description: `Booking ${booking.bookingCode} was submitted by ${req.user!.fullName}.`,
          entityType: 'Booking',
          entityId: String(booking._id),
          destinationTab: 'requests',
          destinationFilter: 'PENDING_GROUP',
        });
      } catch {
        // Non-fatal
      }

      // Create linked conversation for booking communication
      const participants = [
        {
          userId: new mongoose.Types.ObjectId(req.user!.id),
          role: req.user!.role,
          name: req.user!.fullName,
          email: req.user!.email,
        },
      ];
      if (ownerUser) {
        participants.push({
          userId: ownerUser._id,
          role: ownerUser.role,
          name: ownerUser.fullName,
          email: ownerUser.email,
        });
      }

      const conversation = await ConversationModel.create({
        title: `${bookingCode} · ${service.title}`,
        bookingId: booking._id,
        companyId: company._id,
        participants,
        createdBy: new mongoose.Types.ObjectId(req.user!.id),
      });

      booking.conversationId = conversation._id;

      await Promise.all([
        booking.save(),
        ServiceListingModel.updateOne({ _id: service._id }, { $inc: { bookingCount: 1 } }),
        ownerUser
          ? NotificationModel.create({
              userId: ownerUser._id,
              type: 'BOOKING_CREATED',
              title: 'New Service Booking Request',
              message: `${req.user!.fullName} requested "${service.title}" (${bookingCode}).`,
              link: '/workspace',
              metadata: { bookingId: booking._id, bookingCode },
            })
          : Promise.resolve(),
      ]);

      res.status(201).json({ success: true, data: booking });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/bookings/my - Customer's own bookings
bookingsRouter.get(
  '/my',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const bookings = await BookingModel.find({ customerId: req.user!.id })
        .populate('serviceId', 'title slug pricingModel price currency estimatedDeliveryText')
        .populate('companyId', 'name slug logoUrl headquarters verificationStatus')
        .sort({ createdAt: -1 })
        .lean();

      res.json({ success: true, data: bookings });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/bookings/company - Provider company's received bookings
bookingsRouter.get(
  '/company',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const companyId = await resolveProviderCompanyId(req.user);
      if (!companyId) {
        return res.json({ success: true, data: [] });
      }
      const bookings = await BookingModel.find({ companyId })
        .populate('serviceId', 'title slug pricingModel price currency')
        .populate('customerId', 'fullName email phone location companyName')
        .sort({ createdAt: -1 })
        .lean();

      res.json({ success: true, data: bookings });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/v1/bookings/:id - Authorized booking details
bookingsRouter.get('/:id', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid booking ID', 400, 'INVALID_ID'));
    }

    const booking = await BookingModel.findById(req.params.id)
      .populate('serviceId', 'title slug pricingModel price currency estimatedDeliveryText scopeOfWork deliverables')
      .populate('companyId', 'name slug logoUrl headquarters contactEmail verificationStatus')
      .populate('customerId', 'fullName email phone companyName location')
      .populate('documentIds', 'title fileName mimeType sizeBytes createdAt')
      .lean();

    if (!booking) {
      return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
    }

    const userCompanyId = await resolveProviderCompanyId(req.user);
    const isCustomer = String((booking.customerId as unknown as { _id: mongoose.Types.ObjectId })._id) === req.user!.id;
    const isProvider = Boolean(
      userCompanyId &&
        String((booking.companyId as unknown as { _id: mongoose.Types.ObjectId })._id) === userCompanyId
    );

    if (!isCustomer && !isProvider && !isAdminRole(req.user!.role)) {
      return next(new AppError('Access denied to this booking', 403, 'FORBIDDEN'));
    }

    const [quotations, invoice, payment] = await Promise.all([
      QuotationModel.find({ bookingId: booking._id }).sort({ createdAt: -1 }).lean(),
      InvoiceModel.findOne({ bookingId: booking._id }).lean(),
      PaymentModel.findOne({ bookingId: booking._id }).lean(),
    ]);

    res.json({
      success: true,
      data: { booking, quotations, invoice, payment },
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/v1/bookings/:id/status - Controlled booking lifecycle transition
bookingsRouter.patch('/:id/status', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return next(new AppError('Invalid booking ID', 400, 'INVALID_ID'));
    }

    const schema = z.object({
      status: z.enum([
        'PENDING',
        'UNDER_REVIEW',
        'QUOTATION_SENT',
        'AWAITING_CUSTOMER_APPROVAL',
        'ACCEPTED',
        'IN_PROGRESS',
        'ADDITIONAL_INFO_REQUIRED',
        'COMPLETED',
        'CANCELLED',
        'REJECTED',
      ]),
      note: z.string().trim().max(500).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return next(new AppError('Invalid status update', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
    }

    const booking = await BookingModel.findById(req.params.id);
    if (!booking) {
      return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
    }

    const userCompanyId = await resolveProviderCompanyId(req.user);
    const isCustomer = String(booking.customerId) === req.user!.id;
    const isProvider = Boolean(userCompanyId && String(booking.companyId) === userCompanyId);
    const isAdmin = isAdminRole(req.user!.role);

    if (!isCustomer && !isProvider && !isAdmin) {
      return next(new AppError('Access denied', 403, 'FORBIDDEN'));
    }

    const nextStatus = parsed.data.status;
    if (isCustomer && !isAdmin && nextStatus !== 'CANCELLED') {
      return next(new AppError('Customers may only cancel bookings directly', 403, 'FORBIDDEN'));
    }

    const allowed = ALLOWED_TRANSITIONS[booking.status] || [];
    if (!allowed.includes(nextStatus)) {
      return next(
        new AppError(
          `Invalid status transition from ${booking.status} to ${nextStatus}`,
          400,
          'INVALID_STATUS_TRANSITION'
        )
      );
    }

    booking.status = nextStatus;
    if (nextStatus === 'COMPLETED') {
      booking.completedAt = new Date();
    }
    if (nextStatus === 'CANCELLED' && parsed.data.note) {
      booking.cancelledReason = parsed.data.note;
    }
    booking.statusHistory.push({
      status: nextStatus,
      changedBy: new mongoose.Types.ObjectId(req.user!.id),
      changedByRole: req.user!.role,
      note: parsed.data.note,
      changedAt: new Date(),
    });

    await booking.save();

    // If fixed-price booking is ACCEPTED, issue invoice & pending-integration payment record if not yet created
    if (nextStatus === 'ACCEPTED' && booking.agreedPrice !== undefined) {
      const existingInvoice = await InvoiceModel.findOne({ bookingId: booking._id });
      if (!existingInvoice) {
        const payment = await PaymentModel.create({
          bookingId: booking._id,
          customerId: booking.customerId,
          companyId: booking.companyId,
          amount: booking.agreedPrice,
          currency: booking.currency,
          status: 'PENDING_INTEGRATION',
          gateway: 'NONE',
        });
        await InvoiceModel.create({
          invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
          bookingId: booking._id,
          paymentId: payment._id,
          customerId: booking.customerId,
          companyId: booking.companyId,
          lineItems: [{ description: `Legal Service Booking (${booking.bookingCode})`, amount: booking.agreedPrice }],
          subtotal: booking.agreedPrice,
          taxAmount: 0,
          totalAmount: booking.agreedPrice,
          currency: booking.currency,
          status: 'ISSUED',
        });
      }
    }

    // Notify counterpart
    const notifyUserId = isCustomer
      ? (await CompanyModel.findById(booking.companyId).select('ownerId').lean())?.ownerId
      : booking.customerId;

    if (notifyUserId) {
      await NotificationModel.create({
        userId: notifyUserId,
        type: 'BOOKING_STATUS_UPDATED',
        title: `Booking ${booking.bookingCode} Updated`,
        message: `Status changed to ${nextStatus.replace(/_/g, ' ')}${parsed.data.note ? `: ${parsed.data.note}` : '.'}`,
        link: '/workspace',
        metadata: { bookingId: booking._id, status: nextStatus },
      });
    }

    try {
      await AuditLogModel.createAuditEntry({
        userId: req.user!.id,
        userEmail: req.user!.email,
        userRole: req.user!.role,
        action: 'BOOKING_STATUS_UPDATED',
        resource: 'BOOKING',
        resourceId: String(booking._id),
        details: { bookingCode: booking.bookingCode, status: nextStatus },
        status: 'SUCCESS',
      });
    } catch {
      // Non-fatal
    }

    res.json({ success: true, data: booking });
  } catch (err) {
    next(err);
  }
});

// POST /api/v1/bookings/:id/quotations - Provider submits a quotation
bookingsRouter.post(
  '/:id/quotations',
  authenticate,
  requireRole(PROVIDER_ROLES),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
        return next(new AppError('Invalid booking ID', 400, 'INVALID_ID'));
      }

      const schema = z.object({
        amount: z.number().positive(),
        currency: z.string().trim().max(10).default('INR'),
        estimatedDeliveryDays: z.number().int().min(1).optional(),
        scopeNotes: z.string().trim().min(10).max(3000),
        deliverables: z.array(z.string().trim()).default([]),
        validUntil: z.string().optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid quotation details', 400, 'VALIDATION_ERROR', parsed.error.flatten()));
      }

      const booking = await BookingModel.findById(req.params.id);
      if (!booking) {
        return next(new AppError('Booking not found', 404, 'NOT_FOUND'));
      }

      const userCompanyId = await resolveProviderCompanyId(req.user);
      if (!userCompanyId || String(booking.companyId) !== userCompanyId) {
        return next(new AppError('Access denied: booking belongs to another provider', 403, 'FORBIDDEN'));
      }

      const quotation = await QuotationModel.create({
        bookingId: booking._id,
        companyId: booking.companyId,
        serviceId: booking.serviceId,
        customerId: booking.customerId,
        createdBy: new mongoose.Types.ObjectId(req.user!.id),
        amount: parsed.data.amount,
        currency: parsed.data.currency,
        estimatedDeliveryDays: parsed.data.estimatedDeliveryDays,
        scopeNotes: parsed.data.scopeNotes,
        deliverables: parsed.data.deliverables,
        validUntil: parsed.data.validUntil ? new Date(parsed.data.validUntil) : undefined,
        status: 'SENT',
      });

      booking.status = 'QUOTATION_SENT';
      booking.statusHistory.push({
        status: 'QUOTATION_SENT',
        changedBy: new mongoose.Types.ObjectId(req.user!.id),
        changedByRole: req.user!.role,
        note: `Quotation sent: ${parsed.data.currency} ${parsed.data.amount}`,
        changedAt: new Date(),
      });
      await booking.save();

      await NotificationModel.create({
        userId: booking.customerId,
        type: 'QUOTATION_SENT',
        title: `Quotation Received for ${booking.bookingCode}`,
        message: `You received a quotation of ${parsed.data.currency} ${parsed.data.amount.toLocaleString()}.`,
        link: '/workspace',
        metadata: { bookingId: booking._id, quotationId: quotation._id },
      });

      res.status(201).json({ success: true, data: quotation });
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/v1/bookings/quotations/:quotationId/respond - Customer accepts or rejects a quotation
bookingsRouter.post(
  '/quotations/:quotationId/respond',
  authenticate,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!mongoose.Types.ObjectId.isValid(req.params.quotationId)) {
        return next(new AppError('Invalid quotation ID', 400, 'INVALID_ID'));
      }

      const schema = z.object({
        action: z.enum(['ACCEPT', 'REJECT']),
        reason: z.string().trim().max(500).optional(),
      });
      const parsed = schema.safeParse(req.body);
      if (!parsed.success) {
        return next(new AppError('Invalid response payload', 400, 'VALIDATION_ERROR'));
      }

      const quotation = await QuotationModel.findById(req.params.quotationId);
      if (!quotation) {
        return next(new AppError('Quotation not found', 404, 'NOT_FOUND'));
      }

      if (String(quotation.customerId) !== req.user!.id) {
        return next(new AppError('Access denied: only the booking customer can respond', 403, 'FORBIDDEN'));
      }

      if (quotation.status !== 'SENT') {
        return next(new AppError('Quotation has already been responded to', 400, 'ALREADY_RESPONDED'));
      }

      const booking = await BookingModel.findById(quotation.bookingId);
      if (!booking) {
        return next(new AppError('Associated booking not found', 404, 'NOT_FOUND'));
      }

      quotation.respondedAt = new Date();
      if (parsed.data.action === 'ACCEPT') {
        quotation.status = 'ACCEPTED';
        booking.agreedPrice = quotation.amount;
        booking.currency = quotation.currency;
        booking.status = 'ACCEPTED';
        booking.statusHistory.push({
          status: 'ACCEPTED',
          changedBy: new mongoose.Types.ObjectId(req.user!.id),
          changedByRole: req.user!.role,
          note: `Customer accepted quotation (${quotation.currency} ${quotation.amount})`,
          changedAt: new Date(),
        });

        const payment = await PaymentModel.create({
          bookingId: booking._id,
          quotationId: quotation._id,
          customerId: booking.customerId,
          companyId: booking.companyId,
          amount: quotation.amount,
          currency: quotation.currency,
          status: 'PENDING_INTEGRATION',
          gateway: 'NONE',
        });

        await InvoiceModel.create({
          invoiceNumber: `INV-${Date.now().toString(36).toUpperCase()}`,
          bookingId: booking._id,
          paymentId: payment._id,
          customerId: booking.customerId,
          companyId: booking.companyId,
          lineItems: [{ description: `Accepted Quotation (${booking.bookingCode})`, amount: quotation.amount }],
          subtotal: quotation.amount,
          taxAmount: 0,
          totalAmount: quotation.amount,
          currency: quotation.currency,
          status: 'ISSUED',
        });
      } else {
        quotation.status = 'REJECTED';
        quotation.rejectionReason = parsed.data.reason;
        booking.status = 'UNDER_REVIEW';
        booking.statusHistory.push({
          status: 'UNDER_REVIEW',
          changedBy: new mongoose.Types.ObjectId(req.user!.id),
          changedByRole: req.user!.role,
          note: `Customer declined quotation${parsed.data.reason ? `: ${parsed.data.reason}` : ''}`,
          changedAt: new Date(),
        });
      }

      await Promise.all([quotation.save(), booking.save()]);

      const company = await CompanyModel.findById(booking.companyId).select('ownerId').lean();
      if (company?.ownerId) {
        await NotificationModel.create({
          userId: company.ownerId,
          type: parsed.data.action === 'ACCEPT' ? 'QUOTATION_ACCEPTED' : 'QUOTATION_REJECTED',
          title: `Quotation ${parsed.data.action === 'ACCEPT' ? 'Accepted' : 'Declined'}`,
          message: `Customer ${parsed.data.action === 'ACCEPT' ? 'accepted' : 'declined'} quotation for ${booking.bookingCode}.`,
          link: '/workspace',
          metadata: { bookingId: booking._id, quotationId: quotation._id },
        });
      }

      res.json({ success: true, data: { quotation, booking } });
    } catch (err) {
      next(err);
    }
  }
);
