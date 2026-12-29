import { Bell, History, House, Laptop, PlusCircle, Settings, User } from 'lucide-react'

export const HOME = { name: 'Home', Icon: House, path: '/student' }
export const LAPTOPS = { name: 'Laptops', Icon: Laptop, path: '/student/laptops' }
export const REGISTER = { name: 'Register', Icon: PlusCircle, path: '/student/register' }
export const ACTIVITY = { name: 'Activity', Icon: History, path: '/student/security' }
export const PROFILE = { name: 'Profile', Icon: User, path: '/student/profile' }
export const NOTIFICATIONS = { name: 'Notifications', Icon: Bell, path: '/student/notifications' }
export const SETTINGS = { name: 'Settings', Icon: Settings, path: '/student/settings' }

export const TAB_ITEMS = [HOME, LAPTOPS, REGISTER, ACTIVITY, PROFILE]
export const SIDEBAR_ITEMS = [HOME, LAPTOPS, REGISTER, ACTIVITY, NOTIFICATIONS, PROFILE, SETTINGS]
