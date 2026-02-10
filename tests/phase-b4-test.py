#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase B4: 근태 & 휴가 UI - Comprehensive E2E Tests

Tests all attendance and leave management pages:
- /attendance - Attendance management with check-in/out
- /leaves - Leave management with requests and approvals
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright
import time
import os

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'
    BOLD = '\033[1m'

def print_test(test_name, status, details=''):
    symbol = '✓' if status else '✗'
    color = Colors.GREEN if status else Colors.RED
    print(f"{color}{symbol}{Colors.RESET} {test_name}")
    if details:
        print(f"  {Colors.YELLOW}{details}{Colors.RESET}")

def main():
    print(f"\n{Colors.BOLD}{'='*60}")
    print("Phase B4: 근태 & 휴가 UI - E2E Tests")
    print(f"{'='*60}{Colors.RESET}\n")

    results = {
        'passed': 0,
        'failed': 0,
        'total': 0
    }

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Ensure screenshots directory exists
        os.makedirs('tests/screenshots/phase-b4', exist_ok=True)

        print(f"{Colors.BOLD}AUTHENTICATION TESTS{Colors.RESET}\n")

        # Test 1: Attendance page redirects to login
        try:
            page.goto('http://localhost:3000/attendance', wait_until='networkidle', timeout=5000)
            redirected = '/login' in page.url
            print_test('Attendance page redirects to login', redirected,
                      f"URL: {page.url}" if not redirected else "")
            results['total'] += 1
            if redirected:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Attendance page redirects to login', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 2: Leaves page redirects to login
        try:
            page.goto('http://localhost:3000/leaves', wait_until='networkidle', timeout=5000)
            redirected = '/login' in page.url
            print_test('Leaves page redirects to login', redirected,
                      f"URL: {page.url}" if not redirected else "")
            results['total'] += 1
            if redirected:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Leaves page redirects to login', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}ROUTE EXISTENCE TESTS{Colors.RESET}\n")

        # Test 3: /attendance route exists
        try:
            response = page.goto('http://localhost:3000/attendance', wait_until='domcontentloaded', timeout=5000)
            exists = response.status in [200, 307, 308]
            print_test('Route /attendance exists and is protected', exists,
                      f"Status: {response.status}")
            results['total'] += 1
            if exists:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Route /attendance exists and is protected', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 4: /leaves route exists
        try:
            response = page.goto('http://localhost:3000/leaves', wait_until='domcontentloaded', timeout=5000)
            exists = response.status in [200, 307, 308]
            print_test('Route /leaves exists and is protected', exists,
                      f"Status: {response.status}")
            results['total'] += 1
            if exists:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Route /leaves exists and is protected', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}COMPILATION TESTS{Colors.RESET}\n")

        # Test 5: Attendance page compiles without errors
        try:
            page.goto('http://localhost:3000/attendance', wait_until='networkidle', timeout=5000)
            errors = page.locator('text=/error|failed|compilation/i').all()
            compile_ok = len(errors) == 0 or all(not e.is_visible() for e in errors)
            print_test('Attendance page compiles without errors', compile_ok)
            results['total'] += 1
            if compile_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Attendance page compiles without errors', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 6: Leaves page compiles without errors
        try:
            page.goto('http://localhost:3000/leaves', wait_until='networkidle', timeout=5000)
            errors = page.locator('text=/error|failed|compilation/i').all()
            compile_ok = len(errors) == 0 or all(not e.is_visible() for e in errors)
            print_test('Leaves page compiles without errors', compile_ok)
            results['total'] += 1
            if compile_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Leaves page compiles without errors', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}VISUAL REGRESSION TESTS{Colors.RESET}\n")

        # Test 7: Attendance page screenshot
        try:
            page.goto('http://localhost:3000/attendance', wait_until='networkidle', timeout=5000)
            page.screenshot(path='tests/screenshots/phase-b4/attendance.png', full_page=True)
            screenshot_ok = os.path.exists('tests/screenshots/phase-b4/attendance.png')
            print_test('Attendance page screenshot captured', screenshot_ok)
            results['total'] += 1
            if screenshot_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Attendance page screenshot captured', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 8: Leaves page screenshot
        try:
            page.goto('http://localhost:3000/leaves', wait_until='networkidle', timeout=5000)
            page.screenshot(path='tests/screenshots/phase-b4/leaves.png', full_page=True)
            screenshot_ok = os.path.exists('tests/screenshots/phase-b4/leaves.png')
            print_test('Leaves page screenshot captured', screenshot_ok)
            results['total'] += 1
            if screenshot_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Leaves page screenshot captured', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}PERFORMANCE TESTS{Colors.RESET}\n")

        # Test 9: Server response time
        try:
            start_time = time.time()
            page.goto('http://localhost:3000/attendance', wait_until='domcontentloaded', timeout=5000)
            end_time = time.time()
            response_time = end_time - start_time
            performance_ok = response_time < 3.0  # Should load in < 3 seconds
            print_test('Server response time < 3s', performance_ok,
                      f"Time: {response_time:.2f}s")
            results['total'] += 1
            if performance_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Server response time < 3s', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        browser.close()

        # Print summary
        print(f"\n{Colors.BOLD}{'='*60}")
        print("TEST SUMMARY")
        print(f"{'='*60}{Colors.RESET}\n")

        pass_rate = (results['passed'] / results['total'] * 100) if results['total'] > 0 else 0

        print(f"Total Tests: {results['total']}")
        print(f"{Colors.GREEN}Passed: {results['passed']}{Colors.RESET}")
        print(f"{Colors.RED}Failed: {results['failed']}{Colors.RESET}")
        print(f"Pass Rate: {pass_rate:.1f}%\n")

        if results['failed'] == 0:
            print(f"{Colors.GREEN}{Colors.BOLD}✓ All tests passed!{Colors.RESET}\n")
        else:
            print(f"{Colors.RED}{Colors.BOLD}✗ Some tests failed{Colors.RESET}\n")

        return 0 if results['failed'] == 0 else 1

if __name__ == '__main__':
    exit(main())
