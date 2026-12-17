import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

test('1. Typography & Design System Tokens (Manrope + Inter, Deep Plum, Pink & Purple)', () => {
  const css = fs.readFileSync(path.join(root, 'src/index.css'), 'utf-8');
  assert.ok(css.includes('Manrope'), 'Manrope heading font should be configured');
  assert.ok(css.includes('Inter'), 'Inter body font should be configured');
  assert.ok(css.includes('#54258A') || css.includes('54258A'), 'Primary deep purple should be present');
});

test('2. No hardcoded admin passcodes or OTP secrets in client src/', () => {
  const adminCode = fs.readFileSync(path.join(root, 'src/components/AdminPage.tsx'), 'utf-8');
  assert.ok(!adminCode.includes("clean === '123'"), 'Hardcoded admin passcode 123 must be removed');
  assert.ok(!adminCode.includes('Quick Onboarding Unlock'), 'Quick Onboarding Unlock bypass must be removed');
  assert.ok(adminCode.includes('/api/admin/auth/login'), 'AdminPage must authenticate via /api/admin/auth/login');

  const regCode = fs.readFileSync(path.join(root, 'src/components/RegistrationPage.tsx'), 'utf-8');
  assert.ok(!regCode.includes('Temporary OTP:'), 'Temporary OTP banner must not be rendered');
  assert.ok(!regCode.includes('Autofill OTP'), 'Autofill OTP bypass must be removed');
});

test('3. CV Download functionality is wired with jsPDF in ProfilePage & pdfGenerator', () => {
  const profileCode = fs.readFileSync(path.join(root, 'src/components/ProfilePage.tsx'), 'utf-8');
  const pdfCode = fs.readFileSync(path.join(root, 'src/utils/pdfGenerator.ts'), 'utf-8');
  assert.ok(pdfCode.includes('jsPDF'), 'jsPDF should be used in pdfGenerator.ts');
  assert.ok(profileCode.includes('Download CV'), 'Download CV action should exist in ProfilePage');
});

test('4. Mobile Responsiveness breakpoints & drawers exist across core layouts', () => {
  const navbar = fs.readFileSync(path.join(root, 'src/components/Navbar.tsx'), 'utf-8');
  const directory = fs.readFileSync(path.join(root, 'src/components/DirectoryPage.tsx'), 'utf-8');
  const dashboard = fs.readFileSync(path.join(root, 'src/components/DashboardPage.tsx'), 'utf-8');
  const adminShell = fs.readFileSync(path.join(root, 'src/components/admin/AdminShell.tsx'), 'utf-8');

  assert.ok(navbar.includes('md:hidden') && navbar.includes('Menu'), 'Navbar should include mobile menu toggle');
  assert.ok(directory.includes('grid-cols-1') || directory.includes('minmax('), 'Directory should use responsive grid');
  assert.ok(dashboard.includes('lg:hidden') || dashboard.includes('md:hidden'), 'Dashboard should include mobile drawer');
  assert.ok(adminShell.includes('lg:hidden') || adminShell.includes('md:hidden'), 'Admin dashboard should include mobile drawer');
});

test('5. MessagePage uses dedicated viewport layout and hides Footer/Newsletter', () => {
  const appCode = fs.readFileSync(path.join(root, 'src/App.tsx'), 'utf-8');
  const msgCode = fs.readFileSync(path.join(root, 'src/components/MessagePage.tsx'), 'utf-8');
  assert.ok(appCode.includes("currentView !== 'message'"), 'Footer must be hidden on Message page');
  assert.ok(msgCode.includes('h-[calc(100vh-80px)]'), 'MessagePage must fill viewport below navbar');
  assert.ok(msgCode.includes('min-h-0'), 'MessagePage flex containers must use min-h-0');
  assert.ok(!msgCode.includes('scrollIntoView'), 'MessagePage must not scroll outer window via scrollIntoView');
});
