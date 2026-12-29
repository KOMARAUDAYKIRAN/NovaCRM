# Contributing to NovaCRM

## Choose and claim one issue

1. Read the [code of conduct](CODE_OF_CONDUCT.md) and [security policy](SECURITY.md). Use the [backlog](docs/contributor-backlog.md) to choose an open, unassigned issue. Check recent comments for active work.
2. Comment with a short approach, affected files and a verification plan. Mention dependencies or questions. A useful example is “I’d like to take this. I’ll update the contact editor and add a browser test for keyboard focus after cancel.”
3. Wait for a maintainer to assign the issue. For ECWoC recognition, also wait for official project approval and the eligible contribution window. If blocked, post a minimal reproduction and what you tried. Release your assignment if you need to step away.
4. For changes affecting schemas, permissions or API compatibility, agree on a design and rollback plan in the issue before coding. Coordinate shared files with other assignees.

## Set up your fork

Fork KOMARAUDAYKIRAN/NovaCRM on GitHub. Replace YOUR-USERNAME and the sample branch name below.

```sh
git clone https://github.com/YOUR-USERNAME/NovaCRM.git
cd NovaCRM
git remote add upstream https://github.com/KOMARAUDAYKIRAN/NovaCRM.git
git fetch upstream
git switch -c issue-7-password-toggle upstream/main
```

Follow [Run locally](README.md#run-locally). Use a disposable database, fictional records and a separate test account. No paid keys, enterprise tenant or marketplace signup are required. Keep secrets, private records, local exports and build outputs out of commits.

## Verification

From the project root, rebuild after source changes. Replace python3 with python or py on Windows if appropriate.

```sh
docker compose up --build -d
python3 tests/smoke.py
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/browser.py
git diff --check
```

Use a virtual environment for Python dependencies. The tests create users and records. For connector changes run `dotnet run --project tests/Connector` with .NET 10. The upgrade fixture is CI-only. For a documentation-only change, verify links and relevant instructions. State exactly which checks you ran and any that you skipped.

- UI changes should include screenshots with fictional data, keyboard checks, a narrow viewport and both themes.
- API changes should cover a valid request, invalid input, another user's access and viewer restrictions when relevant.
- Database changes should demonstrate a repeatable upgrade and data preservation. Never reset a shared database.

## Submit a pull request

Stage only relevant files, inspect `git diff --cached`, commit and push your topic branch to your fork. Open a pull request targeting upstream main. Include “Closes #7” with your actual issue number, a summary, evidence for each acceptance criterion and setup or migration notes. Address feedback on the same branch. Document any AI assistance and follow organizer rules. Understand and test every submitted change.

Contributions are offered under the [MIT license](LICENSE). Do not include work you lack permission to contribute. Report security concerns privately as explained in SECURITY.md.

## Boundaries for ECWoC

Work on the open-source CRM issues only. Commercial skill development, Agensi listings, sales, payout setup, paid API calls and marketplace packaging are excluded until organizer policy is confirmed. Leave skills/ and its packaging workflow unchanged for event submissions. Existing public files retain their existing license. Do not submit past work as new event contributions.

## Maintainer review

Check assignment and scope, help unblock the contributor, review acceptance evidence and run CI before merging. Coordinate database and interface changes to avoid conflicting work. Keep major features available to contributors. Track event credit only under confirmed organizer rules.
