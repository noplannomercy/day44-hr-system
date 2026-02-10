from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=False)
    page = browser.new_page()

    try:
        # Navigate to login page
        print("1. Navigating to login page...")
        page.goto('http://localhost:3000/login')
        page.wait_for_load_state('networkidle')
        time.sleep(1)

        # Fill in email
        print("2. Filling in email...")
        page.fill('input[type="email"]', 'admin@test.com')

        # Select ADMIN role using keyboard
        print("3. Selecting ADMIN role...")
        page.click('button[id="role"]')  # Open dropdown
        time.sleep(1)
        page.keyboard.press('ArrowDown')  # Navigate to first option (ADMIN)
        time.sleep(0.5)
        page.keyboard.press('Enter')  # Select
        time.sleep(0.5)

        # Click login button
        print("4. Clicking login button...")
        page.click('button[type="submit"]')

        # Wait for redirect to dashboard
        print("5. Waiting for dashboard...")
        page.wait_for_url('http://localhost:3000/', timeout=10000)
        page.wait_for_load_state('networkidle')
        print("   Logged in successfully!")

        # Navigate to salaries page
        print("\n6. Navigating to salaries page...")
        page.goto('http://localhost:3000/salaries')
        page.wait_for_load_state('networkidle')
        time.sleep(2)

        # Click "급여 등록" button
        print("\n7. Looking for salary creation button...")
        page.wait_for_selector('text=급여 등록', timeout=5000)
        page.click('text=급여 등록')
        time.sleep(1)
        print("   Dialog opened!")

        # Fill in the form
        print("\n8. Filling in salary form...")

        # Select employee
        print("  - Selecting employee...")
        page.click('button[role="combobox"]')
        time.sleep(1)
        page.keyboard.press('ArrowDown')  # Select first employee
        time.sleep(0.5)
        page.keyboard.press('Enter')
        time.sleep(0.5)

        # Enter yearMonth
        print("  - Entering yearMonth (2024-12)...")
        page.fill('input[type="month"]', '2024-12')
        time.sleep(0.5)

        # Enter numbers
        print("  - Entering salaries...")
        inputs = page.query_selector_all('input[type="number"]')
        print(f"     Found {len(inputs)} number inputs")
        if len(inputs) >= 3:
            inputs[0].fill('5000000')  # baseSalary
            print("     baseSalary: 5000000")
            inputs[1].fill('200000')   # mealAllowance
            print("     mealAllowance: 200000")
            inputs[2].fill('500000')   # tax
            print("     tax: 500000")

        time.sleep(1)

        # Submit form
        print("\n9. Submitting form...")
        page.click('button[type="submit"]:has-text("등록")')

        # Wait and check for errors
        print("\n10. Waiting for response...")
        time.sleep(5)

        print("\nTest completed! Check the browser window.")
        time.sleep(5)

    except Exception as e:
        print(f"\nError occurred: {e}")
        import traceback
        traceback.print_exc()
    finally:
        browser.close()
