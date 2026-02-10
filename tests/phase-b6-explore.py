#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase B6: 급여/인사평가 UI - Test Exploration Script

This script explores the Phase B6 pages to identify all testable elements:
- /salaries - Salary management (role-based)
- /evaluations - Employee evaluations (role-based)

It generates a comprehensive list of test scenarios for the test suite.
"""

import sys
import io
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')
sys.stderr = io.TextIOWrapper(sys.stderr.buffer, encoding='utf-8', errors='replace')

from playwright.sync_api import sync_playwright
import json

def explore_page(page, url, page_name):
    """Explore a page and return all testable elements"""
    print(f"\n{'='*60}")
    print(f"Exploring: {page_name}")
    print(f"URL: {url}")
    print(f"{'='*60}\n")

    page.goto(url, wait_until='networkidle', timeout=10000)
    page.wait_for_timeout(1000)

    results = {
        'page_name': page_name,
        'url': url,
        'elements': {},
        'tests': []
    }

    # Check if redirected to login
    if '/login' in page.url:
        results['redirected_to_login'] = True
        results['tests'].append({
            'type': 'Authentication',
            'test': f'{page_name} redirects to login when not authenticated'
        })
        print(f"✓ Redirected to login (authentication protected)")
        return results

    results['redirected_to_login'] = False

    # Get page title
    title = page.title()
    results['title'] = title
    print(f"Page Title: {title}")

    # Find all headings
    headings = page.locator('h1, h2, h3').all()
    results['elements']['headings'] = []
    for h in headings:
        if h.is_visible():
            text = h.text_content()
            results['elements']['headings'].append(text)
            print(f"  Heading: {text}")

    # Find all tables
    tables = page.locator('table').all()
    results['elements']['tables'] = len(tables)
    print(f"  Tables: {results['elements']['tables']} found")

    # Find all buttons
    buttons = page.locator('button').all()
    results['elements']['buttons'] = []
    for btn in buttons:
        if btn.is_visible():
            text = btn.text_content() or btn.get_attribute('aria-label') or 'No text'
            results['elements']['buttons'].append(text.strip())
    print(f"  Buttons: {len(results['elements']['buttons'])} found")

    # Find all forms
    forms = page.locator('form').all()
    results['elements']['forms'] = len(forms)
    print(f"  Forms: {results['elements']['forms']} found")

    # Generate test scenarios
    tests = []

    # Page load test
    tests.append({
        'type': 'Page Load',
        'test': f'{page_name} loads successfully'
    })

    # Content tests
    if results['elements']['headings']:
        tests.append({
            'type': 'Content',
            'test': f'{page_name} displays correct heading'
        })

    if results['elements']['tables'] > 0:
        tests.append({
            'type': 'Content',
            'test': f'{page_name} displays data table'
        })

    if any('등록' in btn or 'Register' in btn for btn in results['elements']['buttons']):
        tests.append({
            'type': 'Interaction',
            'test': f'{page_name} has create button'
        })

    # Screenshot test
    tests.append({
        'type': 'Visual',
        'test': f'{page_name} visual regression test'
    })

    # Responsive test
    tests.append({
        'type': 'Responsive',
        'test': f'{page_name} is responsive on mobile viewport'
    })

    results['tests'] = tests

    return results

def main():
    print("="*60)
    print("Phase B6: 급여/인사평가 UI - Test Exploration")
    print("="*60)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Pages to explore
        pages_to_test = [
            ('http://localhost:3000/salaries', 'Salaries Page'),
            ('http://localhost:3000/evaluations', 'Evaluations Page'),
        ]

        all_results = []
        all_tests = []

        for url, page_name in pages_to_test:
            try:
                results = explore_page(page, url, page_name)
                all_results.append(results)
                all_tests.extend(results['tests'])
            except Exception as e:
                print(f"✗ Error exploring {page_name}: {str(e)}")

        browser.close()

        # Print summary
        print(f"\n{'='*60}")
        print("EXPLORATION SUMMARY")
        print(f"{'='*60}\n")

        print(f"Pages Explored: {len(all_results)}")
        print(f"Total Tests Identified: {len(all_tests)}\n")

        # Group tests by type
        test_types = {}
        for test in all_tests:
            test_type = test['type']
            if test_type not in test_types:
                test_types[test_type] = []
            test_types[test_type].append(test['test'])

        print("Tests by Category:")
        for test_type, tests in sorted(test_types.items()):
            print(f"\n{test_type} ({len(tests)} tests):")
            for test in tests:
                print(f"  - {test}")

        # Save results
        with open('tests/phase-b6-exploration.json', 'w', encoding='utf-8') as f:
            json.dump(all_results, f, indent=2, ensure_ascii=False)

        print(f"\n{'='*60}")
        print("Exploration complete!")
        print("Results saved to: tests/phase-b6-exploration.json")
        print(f"{'='*60}")

if __name__ == '__main__':
    main()
