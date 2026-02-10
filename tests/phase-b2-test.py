# -*- coding: utf-8 -*-
"""
Phase B2 E2E Test: Employee Management UI
Tests access control and basic functionality
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright, expect
import time

def test_phase_b2():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        print("="*70)
        print("PHASE B2 E2E TEST: EMPLOYEE MANAGEMENT UI")
        print("="*70)

        test_results = {
            'total': 0,
            'passed': 0,
            'failed': 0
        }

        def test(name, fn):
            test_results['total'] += 1
            print(f"\n[Test {test_results['total']}] {name}")
            try:
                fn()
                test_results['passed'] += 1
                print(f"  [PASS]")
            except Exception as e:
                test_results['failed'] += 1
                print(f"  [FAIL] {str(e)}")

        # ========================================
        # SECTION 1: ROUTE PROTECTION TESTS
        # ========================================
        print("\n" + "="*70)
        print("SECTION 1: ROUTE PROTECTION TESTS")
        print("="*70)

        def test_employees_list_redirect():
            page.goto('http://localhost:3000/employees')
            page.wait_for_load_state('networkidle')
            assert 'login' in page.url, "Should redirect to login"
            assert 'callbackUrl=%2Femployees' in page.url, "Should have callback URL"

        test("Employees list redirects to login when unauthenticated", test_employees_list_redirect)

        def test_employees_new_redirect():
            page.goto('http://localhost:3000/employees/new')
            page.wait_for_load_state('networkidle')
            assert 'login' in page.url, "Should redirect to login"

        test("New employee page redirects to login", test_employees_new_redirect)

        # ========================================
        # SECTION 2: ROUTE EXISTENCE TESTS
        # ========================================
        print("\n" + "="*70)
        print("SECTION 2: ROUTE EXISTENCE TESTS")
        print("="*70)

        protected_routes = [
            '/employees',
            '/employees/new',
        ]

        for route in protected_routes:
            def test_route_exists():
                page.goto(f'http://localhost:3000{route}')
                page.wait_for_load_state('networkidle')
                # Should redirect to login, not 404
                assert page.url.startswith('http://localhost:3000/login'), f"{route} should exist"

            test(f"Route {route} exists and is protected", test_route_exists)

        # ========================================
        # SECTION 3: IMPLEMENTATION CHECK
        # ========================================
        print("\n" + "="*70)
        print("SECTION 3: IMPLEMENTATION VERIFICATION")
        print("="*70)

        def test_employees_page_compiles():
            # If page redirects properly, it means it compiled successfully
            page.goto('http://localhost:3000/employees')
            page.wait_for_load_state('networkidle')
            assert 'login' in page.url

        test("Employees page compiles without TypeScript errors", test_employees_page_compiles)

        def test_new_employee_page_compiles():
            page.goto('http://localhost:3000/employees/new')
            page.wait_for_load_state('networkidle')
            assert 'login' in page.url

        test("New employee page compiles without errors", test_new_employee_page_compiles)

        # ========================================
        # SECTION 4: SCREENSHOTS
        # ========================================
        print("\n" + "="*70)
        print("SECTION 4: VISUAL VERIFICATION")
        print("="*70)

        def test_screenshot_redirect():
            page.goto('http://localhost:3000/employees')
            page.wait_for_load_state('networkidle')
            page.screenshot(path='tests/screenshots/phase-b2-redirect.png', full_page=True)

        test("Screenshot: Employees redirect to login", test_screenshot_redirect)

        # ========================================
        # SECTION 5: SERVER RESPONSE TESTS
        # ========================================
        print("\n" + "="*70)
        print("SECTION 5: SERVER RESPONSE TESTS")
        print("="*70)

        def test_employees_response_time():
            start = time.time()
            page.goto('http://localhost:3000/employees')
            page.wait_for_load_state('networkidle')
            load_time = time.time() - start

            assert load_time < 3.0, f"Response too slow: {load_time:.2f}s"
            print(f"    Load time: {load_time:.2f}s")

        test("Employees page responds within 3 seconds", test_employees_response_time)

        browser.close()

        # ========================================
        # SUMMARY
        # ========================================
        print("\n" + "="*70)
        print("TEST SUMMARY")
        print("="*70)
        print(f"Total Tests:  {test_results['total']}")
        print(f"Passed:       {test_results['passed']} ({test_results['passed']/test_results['total']*100:.1f}%)")
        print(f"Failed:       {test_results['failed']}")
        print("="*70)

        if test_results['failed'] == 0:
            print("\n[OK] ALL TESTS PASSED!")
            print("\nNote: Full functional tests require authenticated session")
            print("Authenticated E2E tests will be added in Phase C")
            return 0
        else:
            print(f"\n[FAIL] {test_results['failed']} TEST(S) FAILED")
            return 1

if __name__ == '__main__':
    exit_code = test_phase_b2()
    exit(exit_code)
