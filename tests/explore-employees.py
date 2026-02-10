# -*- coding: utf-8 -*-
"""
Explore employees pages to identify testable elements
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright
import json

def explore_employees():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        print("="*70)
        print("EXPLORING EMPLOYEES PAGES")
        print("="*70)

        # Since we need authentication, we'll just check what we can access
        print("\n[1] EMPLOYEES LIST PAGE (Unauthenticated)")
        print("-" * 70)
        page.goto('http://localhost:3000/employees')
        page.wait_for_load_state('networkidle')

        current_url = page.url
        print(f"Current URL: {current_url}")

        if 'login' in current_url:
            print("[OK] Redirects to login (expected - authentication required)")
            page.screenshot(path='tests/screenshots/explore-employees-redirect.png')
        else:
            # If authenticated, explore the page
            page.screenshot(path='tests/screenshots/explore-employees-list.png', full_page=True)

            # Check for key elements
            print("\nKey Elements:")

            # Header/Title
            headings = page.locator('h1').all()
            for h in headings:
                print(f"  - H1: {h.inner_text()}")

            # Buttons
            buttons = page.locator('button').all()
            print(f"  - Buttons: {len(buttons)}")
            for i, btn in enumerate(buttons[:5]):  # First 5
                text = btn.inner_text()
                if text:
                    print(f"    [{i+1}] {text}")

            # Links
            links = page.locator('a').all()
            print(f"  - Links: {len(links)}")

            # Search/Filter
            inputs = page.locator('input').all()
            print(f"  - Input fields: {len(inputs)}")

            selects = page.locator('select').all()
            print(f"  - Select dropdowns: {len(selects)}")

            # Table
            tables = page.locator('table').all()
            if tables:
                print(f"  - Tables: {len(tables)}")
                rows = page.locator('table tbody tr').all()
                print(f"    - Table rows: {len(rows)}")

        # Try new employee page
        print("\n[2] NEW EMPLOYEE PAGE (Unauthenticated)")
        print("-" * 70)
        page.goto('http://localhost:3000/employees/new')
        page.wait_for_load_state('networkidle')

        if 'login' in page.url:
            print("[OK] Redirects to login (expected)")
        else:
            page.screenshot(path='tests/screenshots/explore-employees-new.png', full_page=True)
            print("[OK] Form page loaded")

            # Form elements
            inputs = page.locator('input').all()
            print(f"  - Form inputs: {len(inputs)}")

            selects = page.locator('select').all()
            print(f"  - Form selects: {len(selects)}")

        browser.close()

        print("\n" + "="*70)
        print("EXPLORATION COMPLETE")
        print("="*70)
        print("\nNote: Full testing requires authenticated session")
        print("Phase B2 tests will focus on authenticated state")

if __name__ == '__main__':
    explore_employees()
