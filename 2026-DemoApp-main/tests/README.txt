RUNNING THE APPLICATION TESTS

Run these commands from 2026-DemoApp-main:

  npm test
  npm run test:coverage
  npm run test:integration

Unit tests run without starting Next.js, Redis, Clerk or your existing database.
Integration tests require the supplied Windows pocketbase.exe. They create a
temporary database with the real project migrations on a free local port, create
a temporary superuser, exercise the actual API handlers, then stop and clean up.
They do not change the existing pb_data directory or require your credentials.

For live HTTP checks, first run npm run dev in a separate terminal. In PowerShell:

  $env:TEST_BASE_URL = 'http://localhost:3000'
  npm run test:http

Use the actual port if Next.js starts on a different one. HTTP tests use your
running application's services and only perform read-only GET requests. Without
TEST_BASE_URL they are explicitly skipped. These tests follow the supplied guide's
HTTP status/content approach; they do not fill forms or execute JavaScript.

Watch mode:
  npm run test:watch

Coverage report:
  tests/coverage/index.html

The Jest testMatch setting isolates tests/unit/*.test.ts(x) from the existing
Playwright *.spec.ts examples. Every new test and helper is under tests/.
The old example.ts/example.spec.ts are preserved; their checks of playwright.dev
do not verify this app. npm run test:e2e continues to invoke Playwright separately.

KNOWN FAILURES
Tests labelled KNOWN DEFECT use Jest test.failing. Jest reports them as passed
when the desired assertion fails, and fails them if the defect stops reproducing.
A custom reporter lists these separately. A green run therefore does not mean
all app features work. See RESULTS.txt for the 13 reproduced cases. After fixing
each defect, remove .failing from its regression test and keep the assertion.
Numeric nonnegative prices and nonblank text are the chosen validation criteria
for these negative tests; the existing application does not implement them.

The suite includes normal, empty, long, numeric, Unicode, wildcard, delimiter and
HTML-like inputs. URLs are encoded when testing the API directly. Separate form
regressions expose that the current UI fails to encode its own URLs.

Async Server Components are tested by awaiting the function and rendering its JSX.
This verifies page logic/output, not the Next.js rendering runtime. Clerk, Redis,
image loading and navigation need real browser/service tests beyond these mocks.
100% measured code coverage does not prove all possible behaviours are correct.
