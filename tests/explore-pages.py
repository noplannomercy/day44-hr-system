# -*- coding: utf-8 -*-
"""
Explore all pages to identify testable elements
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright
import json

def explore_pages():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        print("="*60)
        print("EXPLORING PAGES FOR TEST IDENTIFICATION")
        print("="*60)

        # 1. Login Page
        print("\n[1] LOGIN PAGE")
        print("-" * 60)
        page.goto('http://localhost:3000/login')
        page.wait_for_load_state('networkidle')

        # Take screenshot
        page.screenshot(path='tests/screenshots/explore-login.png', full_page=True)
        print("Screenshot saved: explore-login.png")

        # Get all interactive elements
        print("\nInteractive Elements:")
        buttons = page.locator('button').all()
        print(f"  - Buttons: {len(buttons)}")
        for i, btn in enumerate(buttons):
            text = btn.inner_text()
            print(f"    [{i+1}] {text}")

        inputs = page.locator('input').all()
        print(f"  - Input fields: {len(inputs)}")
        for i, inp in enumerate(inputs):
            type_attr = inp.get_attribute('type')
            placeholder = inp.get_attribute('placeholder')
            print(f"    [{i+1}] type={type_attr}, placeholder={placeholder}")

        selects = page.locator('select').all()
        print(f"  - Select dropdowns: {len(selects)}")

        links = page.locator('a').all()
        print(f"  - Links: {len(links)}")

        # Get page structure
        print("\nPage Structure:")
        headings = page.locator('h1, h2, h3, h4, h5, h6').all()
        for heading in headings:
            tag = heading.evaluate('el => el.tagName')
            text = heading.inner_text()
            print(f"  - {tag}: {text}")

        # 2. Try to access dashboard (will redirect to login)
        print("\n[2] DASHBOARD PAGE (Unauthenticated)")
        print("-" * 60)
        page.goto('http://localhost:3000/')
        page.wait_for_load_state('networkidle')

        current_url = page.url
        print(f"Current URL: {current_url}")

        if 'login' in current_url:
            print("[OK] Redirects to login (expected - no authentication)")
        else:
            # If somehow we're on dashboard, explore it
            page.screenshot(path='tests/screenshots/explore-dashboard.png', full_page=True)
            print("Screenshot saved: explore-dashboard.png")

            # Check for sidebar
            sidebar = page.locator('aside')
            if sidebar.count() > 0:
                print("\nSidebar found:")
                menu_links = sidebar.locator('a').all()
                print(f"  - Menu items: {len(menu_links)}")
                for link in menu_links:
                    text = link.inner_text()
                    href = link.get_attribute('href')
                    print(f"    • {text} → {href}")

            # Check for header
            header = page.locator('header')
            if header.count() > 0:
                print("\nHeader found:")
                header_buttons = header.locator('button').all()
                print(f"  - Buttons: {len(header_buttons)}")

        # 3. Check if any other pages are accessible without auth
        print("\n[3] OTHER PAGES (Accessibility Check)")
        print("-" * 60)

        test_routes = [
            '/employees',
            '/departments',
            '/attendance',
            '/leaves',
            '/salaries',
            '/evaluations',
            '/announcements'
        ]

        for route in test_routes:
            page.goto(f'http://localhost:3000{route}')
            page.wait_for_load_state('networkidle')

            if 'login' in page.url:
                print(f"  {route} → Redirects to login (protected)")
            else:
                print(f"  {route} → Accessible")

        # 4. Test viewport sizes
        print("\n[4] RESPONSIVE DESIGN TEST")
        print("-" * 60)

        viewports = [
            ("Mobile", 375, 667),
            ("Tablet", 768, 1024),
            ("Desktop", 1280, 720),
            ("Large Desktop", 1920, 1080)
        ]

        page.goto('http://localhost:3000/login')
        page.wait_for_load_state('networkidle')

        for name, width, height in viewports:
            page.set_viewport_size({"width": width, "height": height})
            page.wait_for_timeout(300)

            # Check if elements are still visible
            card_visible = page.locator('[class*="font-bold"]').filter(has_text="HR").is_visible()
            print(f"  {name} ({width}x{height}): Card visible = {card_visible}")

        # 5. Accessibility checks
        print("\n[5] ACCESSIBILITY CHECKS")
        print("-" * 60)

        page.goto('http://localhost:3000/login')
        page.wait_for_load_state('networkidle')

        # Check for required attributes
        email_input = page.locator('input[type="email"]')
        has_required = email_input.get_attribute('required') is not None
        print(f"  Email input has 'required' attribute: {has_required}")

        # Check for labels
        labels = page.locator('label').all()
        print(f"  Form labels found: {len(labels)}")

        # Check for aria attributes
        buttons_with_aria = page.locator('button[aria-label]').all()
        print(f"  Buttons with aria-label: {len(buttons_with_aria)}")

        # 6. Performance checks
        print("\n[6] PERFORMANCE CHECKS")
        print("-" * 60)

        # Measure page load time
        import time
        start = time.time()
        page.goto('http://localhost:3000/login')
        page.wait_for_load_state('networkidle')
        load_time = time.time() - start
        print(f"  Login page load time: {load_time:.2f}s")

        browser.close()

        print("\n" + "="*60)
        print("EXPLORATION COMPLETE")
        print("="*60)

if __name__ == '__main__':
    explore_pages()
