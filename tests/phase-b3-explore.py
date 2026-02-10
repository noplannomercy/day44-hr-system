#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Phase B3: Organization Management UI - Test Exploration Script

This script explores the Phase B3 pages to identify all testable elements:
- /departments - Department management
- /positions - Position management
- /organization - Organization chart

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

    # Find all buttons
    buttons = page.locator('button').all()
    results['elements']['buttons'] = []
    for btn in buttons:
        if btn.is_visible():
            text = btn.text_content() or btn.get_attribute('aria-label') or 'No text'
            results['elements']['buttons'].append(text.strip())
    print(f"  Buttons: {len(results['elements']['buttons'])} found")
    for btn_text in results['elements']['buttons'][:10]:  # Show first 10
        print(f"    - {btn_text}")

    # Find all links
    links = page.locator('a').all()
    results['elements']['links'] = []
    for link in links:
        if link.is_visible():
            text = link.text_content()
            href = link.get_attribute('href')
            if text and href:
                results['elements']['links'].append({'text': text.strip(), 'href': href})
    print(f"  Links: {len(results['elements']['links'])} found")

    # Find all tables
    tables = page.locator('table').all()
    results['elements']['tables'] = len(tables)
    print(f"  Tables: {results['elements']['tables']} found")

    if tables:
        # Get table headers
        headers = page.locator('th').all()
        results['elements']['table_headers'] = [h.text_content() for h in headers if h.is_visible()]
        print(f"  Table Headers: {results['elements']['table_headers']}")

    # Find all forms
    forms = page.locator('form').all()
    results['elements']['forms'] = len(forms)
    print(f"  Forms: {results['elements']['forms']} found")

    # Find all inputs
    inputs = page.locator('input, textarea, select').all()
    results['elements']['inputs'] = []
    for inp in inputs:
        if inp.is_visible():
            name = inp.get_attribute('name') or inp.get_attribute('id') or 'unnamed'
            input_type = inp.get_attribute('type') or inp.evaluate('el => el.tagName.toLowerCase()')
            placeholder = inp.get_attribute('placeholder') or ''
            results['elements']['inputs'].append({
                'name': name,
                'type': input_type,
                'placeholder': placeholder
            })
    print(f"  Inputs: {len(results['elements']['inputs'])} found")
    for inp in results['elements']['inputs'][:5]:  # Show first 5
        print(f"    - {inp['name']} ({inp['type']})")

    # Find all cards
    cards = page.locator('[class*="card"]').all()
    results['elements']['cards'] = len(cards)
    print(f"  Cards: {results['elements']['cards']} found")

    # Find all dialogs/modals
    dialogs = page.locator('[role="dialog"]').all()
    results['elements']['dialogs'] = len(dialogs)
    print(f"  Dialogs: {results['elements']['dialogs']} found")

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
            'test': f'{page_name} renders data table'
        })
        tests.append({
            'type': 'Content',
            'test': f'{page_name} displays table headers correctly'
        })

    if results['elements']['buttons']:
        tests.append({
            'type': 'UI',
            'test': f'{page_name} displays action buttons'
        })

    # Add button tests
    if '추가' in str(results['elements']['buttons']) or 'Add' in str(results['elements']['buttons']):
        tests.append({
            'type': 'Interaction',
            'test': f'{page_name} opens create dialog on add button click'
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
    print("Phase B3: Organization Management UI - Test Exploration")
    print("="*60)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()

        # Pages to explore
        pages_to_test = [
            ('http://localhost:3000/departments', 'Departments Page'),
            ('http://localhost:3000/positions', 'Positions Page'),
            ('http://localhost:3000/organization', 'Organization Chart Page'),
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
        with open('tests/phase-b3-exploration.json', 'w', encoding='utf-8') as f:
            json.dump(all_results, f, indent=2, ensure_ascii=False)

        print(f"\n{'='*60}")
        print("Exploration complete!")
        print("Results saved to: tests/phase-b3-exploration.json")
        print(f"{'='*60}")

if __name__ == '__main__':
    main()
