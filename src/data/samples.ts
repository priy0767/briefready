import type { SamplePreset } from '../types/brief';

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'bakery-dm',
    code: '01',
    title: 'Bakery WhatsApp DM',
    channel: 'WhatsApp DM',
    clientLabel: 'Bakery Owner',
    receivedAt: '9:14 AM',
    text: 'Hi, please make a modern website for my bakery ASAP. I need a menu page, photo gallery, and a WhatsApp order button.',
  },
  {
    id: 'ecommerce-email',
    code: '02',
    title: 'E-Commerce App Email',
    channel: 'Client Email',
    clientLabel: 'Skincare Brand',
    receivedAt: '2:40 PM',
    text: 'Hey, we want a clean online store for our skincare brand within 3 weeks. Budget is around ₹35,000. Customers should browse a product catalog, add items to a shopping cart, and pay using Razorpay UPI. Also make it simple and SEO friendly, etc.',
  },
  {
    id: 'detailed-spec',
    code: '03',
    title: 'Detailed Clinic Spec',
    channel: 'Project Email',
    clientLabel: 'Northstar Clinic',
    receivedAt: '5:05 PM',
    text: 'We need a 4-page website for Northstar Clinic with a home page, services page, contact form, and appointment booking form. Launch deadline is 20th January 2027. Budget is $1,800. We will provide all clinic photos, doctor bios, and final page copy in Google Drive. Deploy on Vercel using our existing GoDaddy domain. Done means responsive on mobile and desktop and GitHub source code handed over.',
  },
];
