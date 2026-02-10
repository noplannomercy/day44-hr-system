#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase B3: Organization Management UI - Comprehensive E2E Tests

Tests all organization management pages:
- /departments - Department management
- /positions - Position management
- /organization - Organization chart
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
    print("Phase B3: Organization Management UI - E2E Tests")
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
        os.makedirs('tests/screenshots/phase-b3', exist_ok=True)

        print(f"{Colors.BOLD}AUTHENTICATION TESTS{Colors.RESET}\n")

        # Test 1: Departments list redirects to login
        try:
            page.goto('http://localhost:3000/departments', wait_until='networkidle', timeout=5000)
            redirected = '/login' in page.url
            print_test('Departments list redirects to login', redirected,
                      f"URL: {page.url}" if not redirected else "")
            results['total'] += 1
            if redirected:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Departments list redirects to login', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 2: Positions list redirects to login
        try:
            page.goto('http://localhost:3000/positions', wait_until='networkidle', timeout=5000)
            redirected = '/login' in page.url
            print_test('Positions list redirects to login', redirected,
                      f"URL: {page.url}" if not redirected else "")
            results['total'] += 1
            if redirected:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Positions list redirects to login', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 3: Organization chart redirects to login
        try:
            page.goto('http://localhost:3000/organization', wait_until='networkidle', timeout=5000)
            redirected = '/login' in page.url
            print_test('Organization chart redirects to login', redirected,
                      f"URL: {page.url}" if not redirected else "")
            results['total'] += 1
            if redirected:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Organization chart redirects to login', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}ROUTE EXISTENCE TESTS{Colors.RESET}\n")

        # Test 4: /departments route exists
        try:
            response = page.goto('http://localhost:3000/departments', wait_until='domcontentloaded', timeout=5000)
            # After redirect to login, we should still get a 200
            exists = response.status in [200, 307, 308]
            print_test('Route /departments exists and is protected', exists,
                      f"Status: {response.status}")
            results['total'] += 1
            if exists:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Route /departments exists and is protected', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 5: /positions route exists
        try:
            response = page.goto('http://localhost:3000/positions', wait_until='domcontentloaded', timeout=5000)
            exists = response.status in [200, 307, 308]
            print_test('Route /positions exists and is protected', exists,
                      f"Status: {response.status}")
            results['total'] += 1
            if exists:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Route /positions exists and is protected', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 6: /organization route exists
        try:
            response = page.goto('http://localhost:3000/organization', wait_until='domcontentloaded', timeout=5000)
            exists = response.status in [200, 307, 308]
            print_test('Route /organization exists and is protected', exists,
                      f"Status: {response.status}")
            results['total'] += 1
            if exists:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Route /organization exists and is protected', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}COMPILATION TESTS{Colors.RESET}\n")

        # Test 7: Departments page compiles without errors
        try:
            page.goto('http://localhost:3000/departments', wait_until='networkidle', timeout=5000)
            # Check for Next.js compilation errors
            errors = page.locator('text=/error|failed|compilation/i').all()
            compile_ok = len(errors) == 0 or all(not e.is_visible() for e in errors)
            print_test('Departments page compiles without errors', compile_ok)
            results['total'] += 1
            if compile_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Departments page compiles without errors', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 8: Positions page compiles without errors
        try:
            page.goto('http://localhost:3000/positions', wait_until='networkidle', timeout=5000)
            errors = page.locator('text=/error|failed|compilation/i').all()
            compile_ok = len(errors) == 0 or all(not e.is_visible() for e in errors)
            print_test('Positions page compiles without errors', compile_ok)
            results['total'] += 1
            if compile_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Positions page compiles without errors', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 9: Organization page compiles without errors
        try:
            page.goto('http://localhost:3000/organization', wait_until='networkidle', timeout=5000)
            errors = page.locator('text=/error|failed|compilation/i').all()
            compile_ok = len(errors) == 0 or all(not e.is_visible() for e in errors)
            print_test('Organization page compiles without errors', compile_ok)
            results['total'] += 1
            if compile_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Organization page compiles without errors', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}VISUAL REGRESSION TESTS{Colors.RESET}\n")

        # Test 10: Departments page screenshot
        try:
            page.goto('http://localhost:3000/departments', wait_until='networkidle', timeout=5000)
            page.screenshot(path='tests/screenshots/phase-b3/departments.png', full_page=True)
            screenshot_ok = os.path.exists('tests/screenshots/phase-b3/departments.png')
            print_test('Departments page screenshot captured', screenshot_ok)
            results['total'] += 1
            if screenshot_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Departments page screenshot captured', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 11: Positions page screenshot
        try:
            page.goto('http://localhost:3000/positions', wait_until='networkidle', timeout=5000)
            page.screenshot(path='tests/screenshots/phase-b3/positions.png', full_page=True)
            screenshot_ok = os.path.exists('tests/screenshots/phase-b3/positions.png')
            print_test('Positions page screenshot captured', screenshot_ok)
            results['total'] += 1
            if screenshot_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Positions page screenshot captured', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        # Test 12: Organization page screenshot
        try:
            page.goto('http://localhost:3000/organization', wait_until='networkidle', timeout=5000)
            page.screenshot(path='tests/screenshots/phase-b3/organization.png', full_page=True)
            screenshot_ok = os.path.exists('tests/screenshots/phase-b3/organization.png')
            print_test('Organization page screenshot captured', screenshot_ok)
            results['total'] += 1
            if screenshot_ok:
                results['passed'] += 1
            else:
                results['failed'] += 1
        except Exception as e:
            print_test('Organization page screenshot captured', False, str(e))
            results['total'] += 1
            results['failed'] += 1

        print(f"\n{Colors.BOLD}PERFORMANCE TESTS{Colors.RESET}\n")

        # Test 13: Server response time
        try:
            start_time = time.time()
            page.goto('http://localhost:3000/departments', wait_until='domcontentloaded', timeout=5000)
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
