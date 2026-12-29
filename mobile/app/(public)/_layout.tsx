import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../src/theme/tokens';

export default function PublicLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: 'My Legal Service' }} />
      <Stack.Screen name="services/index" options={{ title: 'Explore Services' }} />
      <Stack.Screen name="services/[slug]" options={{ title: 'Service Details' }} />
      <Stack.Screen name="companies/index" options={{ title: 'Law Firms' }} />
      <Stack.Screen name="companies/[slug]" options={{ title: 'Company Profile' }} />
      <Stack.Screen name="about" options={{ title: 'About Us' }} />
      <Stack.Screen name="contact" options={{ title: 'Contact Us' }} />
      <Stack.Screen name="faqs" options={{ title: 'FAQs' }} />
      <Stack.Screen name="blog/index" options={{ title: 'Insights' }} />
      <Stack.Screen name="careers" options={{ title: 'Careers' }} />
      <Stack.Screen name="jobs/index" options={{ title: 'Jobs & Recruitment' }} />
      <Stack.Screen name="jobs/[jobId]" options={{ title: 'Job Details' }} />
      <Stack.Screen name="partners" options={{ title: 'Clients & Partners' }} />
      <Stack.Screen name="testimonials" options={{ title: 'Testimonials' }} />
      <Stack.Screen name="legal/[type]" options={{ title: 'Legal Policy' }} />
      <Stack.Screen name="cms/[slug]" options={{ title: 'Information' }} />
      <Stack.Screen name="workshops" options={{ title: 'Workshops' }} />
      <Stack.Screen name="consultants" options={{ title: 'Consultants' }} />
    </Stack>
  );
}
