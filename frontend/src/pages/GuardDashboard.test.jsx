import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import GuardDashboard from './GuardDashboard'

// ── Mock AuthContext ──────────────────────────────────────────────────────────
vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({ user: { name: 'Guard One', role: 'GUARD' }, logout: vi.fn() }),
}))

// ── Mock gate API ─────────────────────────────────────────────────────────────
vi.mock('../api/gate', () => ({
  lookupLaptop: vi.fn(),
  lookupStudent: vi.fn(),
  registerStudentLaptop: vi.fn(),
  verifyLaptop: vi.fn(),
  logEntry: vi.fn(),
  logExit: vi.fn(),
  blockLaptop: vi.fn(),
  fetchLogs: vi.fn().mockResolvedValue({ data: [] }),
  fetchTodayStats: vi.fn().mockResolvedValue({
    data: { entriesToday: 0, exitsToday: 0, scansToday: 0, securityAlerts: 0 },
  }),
  fetchNotifications: vi.fn().mockResolvedValue({ data: [] }),
  markNotificationsRead: vi.fn().mockResolvedValue({ data: { message: 'ok' } }),
  registerGuest: vi.fn(),
  guestEntry: vi.fn(),
  guestExit: vi.fn(),
}))

import * as gateApi from '../api/gate'

function renderDashboard() {
  return render(
    <MemoryRouter>
      <GuardDashboard />
    </MemoryRouter>
  )
}

// Helper: build a mock laptop object
function makeLaptop(status = 'PENDING', isInCampus = false) {
  return {
    type: 'laptop',
    id: 'laptop-1',
    serial_number: 'SN-001',
    brand: 'Dell',
    model: 'Latitude',
    qr_code: '12345678',
    is_in_campus: isInCampus,
    photo_url: null,
    verification_status: status,
    verified_at: null,
    verified_by_name: null,
    owner_name: 'Abebe Kebede',
    student_id: 'ETS0001/14',
  }
}

describe('GuardDashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    gateApi.fetchLogs.mockResolvedValue({ data: [] })
    gateApi.fetchTodayStats.mockResolvedValue({
      data: { entriesToday: 0, exitsToday: 0, scansToday: 0, securityAlerts: 0 },
    })
    gateApi.fetchNotifications.mockResolvedValue({ data: [] })
    gateApi.markNotificationsRead.mockResolvedValue({ data: { message: 'ok' } })
  })

  // ── Requirement 3.1 ──────────────────────────────────────────────────────
  it('renders search input on mount', () => {
    renderDashboard()
    expect(screen.getByPlaceholderText(/e\.g\. 48271935/i)).toBeInTheDocument()
  })

  it('renders Scan QR button on mount', () => {
    renderDashboard()
    expect(screen.getByText(/scan qr/i)).toBeInTheDocument()
  })

  // ── Requirement 3.6 ──────────────────────────────────────────────────────
  it('shows error message when lookup returns 404', async () => {
    gateApi.lookupLaptop.mockRejectedValue({
      response: { data: { message: 'No laptop found' } },
    })
    renderDashboard()
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 48271935/i), {
      target: { value: '99999999' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() =>
      expect(screen.getByText(/no laptop found/i)).toBeInTheDocument()
    )
  })

  // ── Requirement 3.3 — PENDING status ─────────────────────────────────────
  it('shows Verify Laptop button and no entry/exit buttons when status is PENDING', async () => {
    gateApi.lookupLaptop.mockResolvedValue({ data: makeLaptop('PENDING') })
    renderDashboard()
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 48271935/i), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() => screen.getByText(/verify laptop/i))

    expect(screen.getByText(/verify laptop/i)).toBeInTheDocument()
    expect(screen.queryByText(/allow entry/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/allow exit/i)).not.toBeInTheDocument()
  })

  // ── Requirement 3.4 — VERIFIED status ────────────────────────────────────
  it('shows Allow Entry and Allow Exit buttons when status is VERIFIED', async () => {
    gateApi.lookupLaptop.mockResolvedValue({ data: makeLaptop('VERIFIED') })
    renderDashboard()
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 48271935/i), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() => screen.getByText(/allow entry/i))

    expect(screen.getByText(/allow entry/i)).toBeInTheDocument()
    expect(screen.getByText(/allow exit/i)).toBeInTheDocument()
    expect(screen.queryByText(/verify laptop/i)).not.toBeInTheDocument()
  })

  // ── Requirement 3.5 — BLOCKED status ─────────────────────────────────────
  it('shows blocked alert and no action buttons when status is BLOCKED', async () => {
    gateApi.lookupLaptop.mockResolvedValue({ data: makeLaptop('BLOCKED') })
    renderDashboard()
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 48271935/i), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() => screen.getByText(/this laptop is blocked/i))

    expect(screen.getByText(/this laptop is blocked/i)).toBeInTheDocument()
    expect(screen.queryByText(/verify laptop/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/allow entry/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/allow exit/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/block laptop/i)).not.toBeInTheDocument()
  })

  // ── Requirement 3.2 — laptop details rendered ─────────────────────────────
  it('renders laptop details after successful lookup', async () => {
    gateApi.lookupLaptop.mockResolvedValue({ data: makeLaptop('VERIFIED') })
    renderDashboard()
    fireEvent.change(screen.getByPlaceholderText(/e\.g\. 48271935/i), {
      target: { value: '12345678' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))
    await waitFor(() => screen.getByText('Abebe Kebede'))

    expect(screen.getByText('Abebe Kebede')).toBeInTheDocument()
    expect(screen.getByText('ETS0001/14')).toBeInTheDocument()
    expect(screen.getByText('Dell')).toBeInTheDocument()
    expect(screen.getByText('Latitude')).toBeInTheDocument()
    expect(screen.getByText('SN-001')).toBeInTheDocument()
  })

  it('lets the guard choose when a student has several laptops', async () => {
    const first = { ...makeLaptop('VERIFIED'), id: 'a', model: 'Latitude', qr_code: '11111111' }
    const second = { ...makeLaptop('PENDING'), id: 'b', model: 'Inspiron', serial_number: 'SN-002', qr_code: '22222222' }
    gateApi.lookupLaptop.mockImplementation(({ code }) =>
      Promise.resolve({ data: code ? second : { ...first, laptops: [first, second] } })
    )
    renderDashboard()
    fireEvent.click(screen.getByRole('button', { name: 'Student ID' }))
    fireEvent.change(screen.getByLabelText('Lookup query'), { target: { value: 'ETS0001/14' } })
    fireEvent.click(screen.getByRole('button', { name: /search/i }))

    fireEvent.click(await screen.findByRole('button', { name: /Dell Inspiron/ }))
    expect(await screen.findByText(/verify laptop/i)).toBeInTheDocument()
    expect(gateApi.lookupLaptop).toHaveBeenLastCalledWith({ code: '22222222' })
  })
})

describe('Guard laptop registration', () => {
  const student = { student_id: 'ETS0001/14', full_name: 'Abebe Kebede', department: 'Software Engineering', photo: null }

  beforeEach(() => {
    vi.clearAllMocks()
    gateApi.fetchLogs.mockResolvedValue({ data: [] })
    gateApi.fetchTodayStats.mockResolvedValue({ data: {} })
    gateApi.fetchNotifications.mockResolvedValue({ data: [] })
    gateApi.registerStudentLaptop.mockResolvedValue({
      data: { laptop: { brand: 'Dell', model: 'XPS 15', serial_number: 'SN-9' }, qrCodeNumber: '87654321' },
    })
  })

  async function openFormFor(id) {
    renderDashboard()
    fireEvent.click(screen.getByRole('button', { name: /register laptop/i }))
    fireEvent.change(screen.getByLabelText(/student id/i), { target: { value: id } })
    fireEvent.click(screen.getByRole('button', { name: /find student/i }))
  }

  it('fetches the owner by ID and never asks for a name or phone', async () => {
    gateApi.lookupStudent.mockResolvedValue({ data: { student, laptops: [] } })
    await openFormFor(' ETS0001/14 ')

    expect(await screen.findByText('Abebe Kebede')).toBeInTheDocument()
    expect(gateApi.lookupStudent).toHaveBeenCalledWith('ETS0001/14')
    expect(screen.queryByLabelText(/name|phone/i)).not.toBeInTheDocument()
  })

  it('registers without a photo and does not label the photo as optional', async () => {
    gateApi.lookupStudent.mockResolvedValue({ data: { student, laptops: [] } })
    await openFormFor('ETS0001/14')
    fireEvent.change(await screen.findByLabelText(/brand/i), { target: { value: 'Dell' } })
    fireEvent.change(screen.getByLabelText(/model/i), { target: { value: 'XPS 15' } })
    fireEvent.change(screen.getByLabelText(/serial number/i), { target: { value: 'SN-9' } })

    expect(screen.getByLabelText('Laptop photo')).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/optional|not mandatory/i)

    fireEvent.click(document.querySelector('.guard-submit'))
    expect(await screen.findByText('8765 4321')).toBeInTheDocument()
    expect(gateApi.registerStudentLaptop).toHaveBeenCalledWith({
      studentId: 'ETS0001/14',
      brand: 'Dell',
      model: 'XPS 15',
      serialNumber: 'SN-9',
      photo: null,
    })
  })

  it('sends the laptop photo when the guard adds one', async () => {
    URL.createObjectURL = vi.fn(() => 'blob:preview')
    URL.revokeObjectURL = vi.fn()
    gateApi.lookupStudent.mockResolvedValue({ data: { student, laptops: [] } })
    await openFormFor('ETS0001/14')
    fireEvent.change(await screen.findByLabelText(/brand/i), { target: { value: 'Dell' } })
    fireEvent.change(screen.getByLabelText(/model/i), { target: { value: 'XPS 15' } })
    fireEvent.change(screen.getByLabelText(/serial number/i), { target: { value: 'SN-9' } })
    const file = new File(['x'], 'laptop.jpg', { type: 'image/jpeg' })
    fireEvent.change(screen.getByLabelText('Laptop photo'), { target: { files: [file] } })
    await screen.findByRole('button', { name: /remove/i })

    fireEvent.click(document.querySelector('.guard-submit'))
    await screen.findByText('8765 4321')
    expect(gateApi.registerStudentLaptop.mock.calls[0][0].photo).toBe(file)
  })

  it('shows the server message for an unknown student ID', async () => {
    gateApi.lookupStudent.mockRejectedValue({ response: { data: { message: 'No student found with this ID' } } })
    await openFormFor('ETS9999/99')
    expect(await screen.findByText('No student found with this ID')).toBeInTheDocument()
    expect(screen.queryByLabelText(/brand/i)).not.toBeInTheDocument()
  })
})
