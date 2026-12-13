export const AUTH_CONTENT = {
  brandName: 'Legal Partner',
  login: {
    badge: 'Secure sign in',
    title: 'Sign in to Legal Partner',
    subtitle: 'Enter your work email and password to access your workspace.',
    emailLabel: 'Work email',
    passwordLabel: 'Password',
    forgotPasswordLabel: 'Forgot password?',
    forgotPasswordHref: '/contact?topic=password-reset',
    submitLabel: 'Sign In',
    submittingLabel: 'Signing in...',
    pendingNotice:
      'Waiting for approval? Access requests are usually reviewed within 1–2 business days.',
    newUserPrompt: 'New to Legal Partner?',
    requestAccessLabel: 'Request access',
    friendlyErrors: {
      pending:
        'Your account request is still waiting for administrator approval. Please check back once you receive confirmation.',
      rejected:
        'Your access request was not approved. Please contact platform support for details.',
      inactive:
        'Your account is currently inactive. Please contact platform administration.',
      suspended:
        'Your account has been temporarily restricted. Please contact platform administration.',
      invalidCredentials:
        'Those details do not match our records. Please check your email and password and try again.',
      sessionExpired:
        'Your session has expired. Please sign in again to continue.',
      rateLimited:
        'Too many sign-in attempts. Please wait a few minutes before trying again.',
    },
  },
  signup: {
    badge: 'Request access',
    title: 'Create your access request',
    subtitle: 'An administrator reviews every request before workspace access is granted.',
    submitLabel: 'Request Access',
    submittingLabel: 'Submitting request...',
    legalNotePrefix: 'By submitting this request, you agree to our',
    privacyLabel: 'Privacy Policy',
    termsLabel: 'Terms of Use',
    pendingScreen: {
      title: 'Your request is pending approval',
      summary:
        'We have received your details and placed your account in the administrator approval queue.',
      nextStepsTitle: 'What happens next',
      nextSteps: [
        'An administrator will verify your firm or candidate details and assign your workspace access.',
        'Approval typically takes 1–2 business days.',
        'Once approved, you can sign in using the email and password you just entered.',
      ],
      contactPrompt: 'Haven’t heard back after two business days?',
      contactLinkLabel: 'Contact our team',
      contactHref: '/contact',
      backToLoginLabel: 'Back to Sign In',
    },
  },
};
