// Captures the README screenshots into docs/screenshots/.
//
// Prerequisites: the API is running (default http://localhost:5000) and the
// client dev server is running (default http://localhost:5173).
//
// Usage (from the repo root):
//   npm run screenshots
//
// Each run registers a new demo user and creates six sample applications, so
// the database gains one user and six applications per run.

import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { chromium } from 'playwright'

const API_URL = process.env.API_URL || 'http://localhost:5000/api'
const APP_URL = process.env.APP_URL || 'http://localhost:5173'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'docs', 'screenshots')

const PASSWORD = 'DemoPass123!'
const DESKTOP = { width: 1280, height: 800 }
const MOBILE = { width: 375, height: 812 }

// Invented but plausible companies, so the screenshots do not suggest real applications.
const SAMPLE_APPLICATIONS = [
  {
    company: 'Lumen Analytics',
    role: 'Junior Data Analyst',
    status: 'applied',
    daysAgo: 21,
    notes: 'Applied through the careers page.',
  },
  {
    company: 'Kestrel Logistics',
    role: 'Frontend Developer',
    status: 'interview',
    daysAgo: 14,
    notes: 'Phone screen went well. Technical round next week.',
  },
  {
    company: 'Brightpath Health',
    role: 'Software Engineer I',
    status: 'applied',
    daysAgo: 9,
    notes: 'Role posted two weeks ago.',
  },
  {
    company: 'Orbitfield Software',
    role: 'React Developer',
    status: 'interview',
    daysAgo: 6,
    notes: 'Panel interview booked for Friday.',
  },
  {
    company: 'Quartz Payments',
    role: 'Full-Stack Engineer',
    status: 'offer',
    daysAgo: 3,
    notes: 'Offer received. Reviewing salary and start date.',
  },
  {
    company: 'Harbor & Pine Media',
    role: 'Web Developer',
    status: 'rejected',
    daysAgo: 12,
    notes: 'Rejected after the portfolio review.',
  },
]

let step = 'starting'

async function apiCall(method, url, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const response = await fetch(url, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const text = await response.text()
  const data = text ? JSON.parse(text) : null
  if (!response.ok) {
    throw new Error(`${method} ${url} returned ${response.status}: ${data?.message ?? text}`)
  }
  return data
}

async function checkServers() {
  step = 'checking the API is reachable'
  try {
    await apiCall('GET', `${API_URL}/health`)
  } catch (err) {
    throw new Error(`API not reachable at ${API_URL}. Start the server first. (${err.message})`)
  }

  step = 'checking the client is reachable'
  try {
    const response = await fetch(APP_URL)
    if (!response.ok) throw new Error(`status ${response.status}`)
  } catch (err) {
    throw new Error(`Client not reachable at ${APP_URL}. Start the client first. (${err.message})`)
  }
}

async function seedDemoUser() {
  step = 'registering the demo user'
  const email = `demo-${Date.now()}@example.com`
  const { token } = await apiCall('POST', `${API_URL}/auth/register`, {
    body: { name: 'Demo Candidate', email, password: PASSWORD },
  })

  step = 'creating sample applications'
  const today = new Date()
  for (const item of SAMPLE_APPLICATIONS) {
    const appliedDate = new Date(today)
    appliedDate.setDate(today.getDate() - item.daysAgo)
    await apiCall('POST', `${API_URL}/applications`, {
      token,
      body: {
        company: item.company,
        role: item.role,
        status: item.status,
        appliedDate: appliedDate.toISOString(),
        notes: item.notes,
      },
    })
  }

  return { email }
}

async function signIn(page, email) {
  await page.goto(`${APP_URL}/login`)
  await page.locator('#email').fill(email)
  await page.locator('#password').fill(PASSWORD)
  await page.getByRole('button', { name: 'Sign in', exact: true }).click()
  await page.waitForURL(`${APP_URL}/`)
  // The dashboard has loaded once the first sample company appears.
  await page
    .getByRole('heading', { name: SAMPLE_APPLICATIONS[0].company, level: 3 })
    .waitFor({ state: 'visible' })
}

function statusFilter(page) {
  return page.getByRole('group', { name: 'Filter by status' })
}

async function shot(page, name, options = {}) {
  step = `capturing ${name}`
  await page.screenshot({ path: path.join(OUT_DIR, name), ...options })
  console.log(`  saved docs/screenshots/${name}`)
}

async function main() {
  await checkServers()
  await mkdir(OUT_DIR, { recursive: true })

  const { email } = await seedDemoUser()

  const browser = await chromium.launch()
  try {
    // login.png: a fresh context has no saved token, so the login page shows.
    {
      const context = await browser.newContext({ viewport: DESKTOP })
      const page = await context.newPage()
      step = 'opening the login page'
      await page.goto(`${APP_URL}/login`)
      await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor()
      await shot(page, 'login.png')
      await context.close()
    }

    // register-validation.png: submit invalid values so the server returns field errors.
    {
      const context = await browser.newContext({ viewport: DESKTOP })
      const page = await context.newPage()
      step = 'opening the register page'
      await page.goto(`${APP_URL}/register`)
      await page.locator('#email').fill('not-an-email')
      await page.locator('#password').fill('short')
      step = 'submitting the register form with invalid values'
      await page.getByRole('button', { name: 'Create account', exact: true }).click()
      await page.getByText('name is required').waitFor()
      await page.getByText('email must be a valid email address').waitFor()
      await page.getByText('password must be 8 to 72 characters').waitFor()
      await shot(page, 'register-validation.png')
      await context.close()
    }

    // Dashboard shots share one signed-in session, in this order.
    const context = await browser.newContext({ viewport: DESKTOP })
    const page = await context.newPage()
    step = 'signing in as the demo user'
    await signIn(page, email)

    // dashboard.png: desktop, no filter.
    await shot(page, 'dashboard.png', { fullPage: true })

    // application-form.png: the create form open with the filter on All.
    step = 'opening the new application form'
    await page.getByRole('button', { name: 'New application', exact: true }).click()
    await page.getByRole('heading', { name: 'New application', exact: true }).waitFor()
    await shot(page, 'application-form.png', { fullPage: true })
    step = 'closing the form'
    await page.getByRole('button', { name: 'Cancel', exact: true }).click()

    // dashboard-filtered.png: the Interview filter active.
    step = 'applying the Interview filter'
    await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/applications?status=interview') && r.ok()),
      statusFilter(page).getByRole('button', { name: 'Interview', exact: true }).click(),
    ])
    await page
      .getByRole('heading', { name: 'Kestrel Logistics', level: 3 })
      .waitFor({ state: 'visible' })
    await shot(page, 'dashboard-filtered.png', { fullPage: true })

    // dashboard-mobile.png: 375px wide, filter back to All.
    step = 'switching to the mobile layout'
    await statusFilter(page).getByRole('button', { name: 'All', exact: true }).click()
    await page.getByRole('heading', { name: SAMPLE_APPLICATIONS[0].company, level: 3 }).waitFor()
    await page.setViewportSize(MOBILE)
    await shot(page, 'dashboard-mobile.png', { fullPage: true })

    await context.close()
  } finally {
    await browser.close()
  }

  console.log(`Done. Demo user: ${email}`)
}

main().catch((err) => {
  console.error(`Screenshot run failed while ${step}:`)
  console.error(err.message)
  process.exitCode = 1
})
