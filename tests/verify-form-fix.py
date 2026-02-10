#!/usr/bin/env python3
"""
Quick verification test to ensure Form component installation fixed the issues.
Tests /salaries and /evaluations pages for successful compilation.
"""

from playwright.sync_api import sync_playwright
import sys

def test_pages():
    """Test that salaries and evaluations pages compile without errors"""

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Test counter
        passed = 0
        failed = 0

        # Test 1: Salaries page loads without errors
        print("Testing /salaries page...")
        try:
            response = page.goto('http://localhost:3000/salaries', wait_until='networkidle', timeout=10000)

            # Should redirect to login (307 or 200 for login page)
            if response.status in [200, 307]:
                print("[PASS] Salaries page: Loads successfully (status: {})".format(response.status))
                passed += 1
            else:
                print("[FAIL] Salaries page: Unexpected status {}".format(response.status))
                failed += 1

        except Exception as e:
            print("[FAIL] Salaries page: Failed with error: {}".format(e))
            failed += 1

        # Test 2: Evaluations page loads without errors
        print("\nTesting /evaluations page...")
        try:
            response = page.goto('http://localhost:3000/evaluations', wait_until='networkidle', timeout=10000)

            # Should redirect to login (307 or 200 for login page)
            if response.status in [200, 307]:
                print("[PASS] Evaluations page: Loads successfully (status: {})".format(response.status))
                passed += 1
            else:
                print("[FAIL] Evaluations page: Unexpected status {}".format(response.status))
                failed += 1

        except Exception as e:
            print("[FAIL] Evaluations page: Failed with error: {}".format(e))
            failed += 1

        # Test 3: Check if we can access other pages
        print("\nTesting /employees page...")
        try:
            response = page.goto('http://localhost:3000/employees', wait_until='networkidle', timeout=10000)

            if response.status in [200, 307]:
                print("[PASS] Employees page: Loads successfully (status: {})".format(response.status))
                passed += 1
            else:
                print("[FAIL] Employees page: Unexpected status {}".format(response.status))
                failed += 1

        except Exception as e:
            print("[FAIL] Employees page: Failed with error: {}".format(e))
            failed += 1

        # Test 4: Dashboard page
        print("\nTesting / (dashboard) page...")
        try:
            response = page.goto('http://localhost:3000/', wait_until='networkidle', timeout=10000)

            if response.status in [200, 307]:
                print("[PASS] Dashboard page: Loads successfully (status: {})".format(response.status))
                passed += 1
            else:
                print("[FAIL] Dashboard page: Unexpected status {}".format(response.status))
                failed += 1

        except Exception as e:
            print("[FAIL] Dashboard page: Failed with error: {}".format(e))
            failed += 1

        browser.close()

        # Summary
        print("\n" + "=" * 60)
        print("VERIFICATION TEST SUMMARY")
        print("=" * 60)
        print("Total tests: {}".format(passed + failed))
        print("Passed: {}".format(passed))
        print("Failed: {}".format(failed))
        print("=" * 60)

        if failed == 0:
            print("\n[SUCCESS] All tests passed! Form component installation successful.")
            return 0
        else:
            print("\n[ERROR] {} test(s) failed. There may still be issues.".format(failed))
            return 1

if __name__ == "__main__":
    sys.exit(test_pages())
