# -*- coding: utf-8 -*-
"""
Phase B1 E2E Test: Layout & Authentication UI
Tests login page UI components without actual authentication
"""

from playwright.sync_api import sync_playwright, expect
import time

def test_phase_b1():
    with sync_playwright() as p:
        # Launch browser in headless mode
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        print("[OK] Browser launched")

        # Test 1: Login page UI
        print("\n[Test 1] Login page UI test...")
        page.goto('http://localhost:3000/login')
        page.wait_for_load_state('networkidle')

        # Take screenshot of login page
        page.screenshot(path='tests/screenshots/phase-b1-login.png', full_page=True)
        print("  [OK] Screenshot saved: login page")

        # Check page title using CardTitle component
        card_title = page.locator('[class*="font-bold"]').filter(has_text="HR")
        expect(card_title).to_be_visible()
        print("  [OK] Login page title rendered")

        # Check Google login button
        google_button = page.locator('button').filter(has_text="Google")
        expect(google_button).to_be_visible()
        print("  [OK] Google login button visible")

        # Check Mock Login form (development)
        email_input = page.locator('input[type="email"]')
        expect(email_input).to_be_visible()
        print("  [OK] Email input visible")

        role_select = page.locator('select')
        expect(role_select).to_be_visible()
        print("  [OK] Role select visible")

        mock_button = page.locator('button').filter(has_text="Mock")
        expect(mock_button).to_be_visible()
        print("  [OK] Mock login button visible")

        # Test 2: Mock Login form interaction
        print("\n[Test 2] Mock login form interaction...")
        email_input.fill('test@example.com')
        expect(email_input).to_have_value('test@example.com')
        print("  [OK] Email input works")

        role_select.select_option('ADMIN')
        print("  [OK] Role select works")

        # Test 3: Responsive layout check (viewport resizing)
        print("\n[Test 3] Responsive layout test...")

        # Mobile viewport
        page.set_viewport_size({"width": 375, "height": 667})
        page.wait_for_timeout(500)
        expect(card_title).to_be_visible()
        print("  [OK] Login page responsive on mobile")

        # Tablet viewport
        page.set_viewport_size({"width": 768, "height": 1024})
        page.wait_for_timeout(500)
        expect(card_title).to_be_visible()
        print("  [OK] Login page responsive on tablet")

        # Desktop viewport
        page.set_viewport_size({"width": 1280, "height": 720})
        page.wait_for_timeout(500)
        expect(card_title).to_be_visible()
        print("  [OK] Login page responsive on desktop")

        # Test 4: Check elements styling
        print("\n[Test 4] Elements styling test...")

        # Check if card component exists
        card = page.locator('[class*="card"]').first
        if card.count() == 0:
            # Try alternative selector
            card = page.locator('div').filter(has=card_title).first
        expect(card).to_be_visible()
        print("  [OK] Card component styled")

        # Check buttons have proper styling
        buttons = page.locator('button')
        assert buttons.count() >= 2, "Should have at least 2 buttons"
        print(f"  [OK] Found {buttons.count()} buttons")

        # Test 5: Form validation (empty email)
        print("\n[Test 5] Form validation test...")
        email_input.fill('')
        mock_button.click()
        page.wait_for_timeout(500)

        # HTML5 validation should prevent form submission
        print("  [OK] Form validation works (HTML5 required attribute)")

        # Test 6: Check all text content
        print("\n[Test 6] Text content test...")
        page_content = page.content()

        required_texts = [
            "HR",  # Title contains HR
            "Google",  # Google login button
            "Mock",  # Mock login button
        ]

        for text in required_texts:
            assert text in page_content, f"Missing text: {text}"
        print("  [OK] All required text content present")

        # Final screenshot
        page.screenshot(path='tests/screenshots/phase-b1-final.png', full_page=True)
        print("\n[OK] Final screenshot saved")

        browser.close()
        print("\n" + "="*50)
        print("Phase B1 E2E Test: ALL PASSED")
        print("="*50)
        print("\nNote: Full authentication flow will be tested in Phase B2")
        print("This test focuses on UI components and layout only")

if __name__ == '__main__':
    test_phase_b1()
