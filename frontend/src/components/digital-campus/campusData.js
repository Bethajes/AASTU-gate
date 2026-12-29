import { BarChart3, Laptop, QrCode, ShieldCheck, UserPlus, Users } from 'lucide-react'

export const featureCards = [
  {
    id: 'laptop-gate-pass',
    icon: Laptop,
    title: 'Laptop Gate Pass System',
    points: [
      'Register personal laptops',
      'Generate QR gate passes',
      'View registration history',
      'Secure campus entry and exit',
    ],
  },
]

export const stats = [
  { icon: Users, label: 'Registered Students', value: 12480, suffix: '+' },
  { icon: Laptop, label: 'Registered Laptops', value: 8420, suffix: '+' },
  { icon: QrCode, label: 'Gate Scans Processed', value: 3160, suffix: '+' },
  { icon: ShieldCheck, label: 'Verification Checkpoints', value: 4, suffix: '' },
]

export const serviceCards = [
  { icon: Laptop, label: 'Laptop Gate Pass', href: '#laptop-gate-pass' },
  { icon: UserPlus, label: 'Activate Student Account', href: '/activate' },
]

export const statsIcons = { BarChart3 }
