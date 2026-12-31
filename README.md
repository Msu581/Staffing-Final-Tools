app2 Tr vs Marksheet has old without haarcascade need that file to upload here

## Pages

| Page | Name | Tools |
|---|---|---|
| 1 | Sectoral Code (OLD) | the six original tools, unchanged |
| 2 | Staffing Code | TR-Marksheet Checker, White vs Original + QR Check, Notice Tool for Staffing, Jury / Attendance Tool, NAD Converter |

Page names and tool folders are set in the `CONFIG` block at the top of `script.js`.
Add `#staffing` to the address to open Page 2 directly.

## Updating a staffing tool

Replace `index.html` in its `apps/staffing-...` folder, then add this line just before `</body>`
(replacing any `portal-bar.js` line already in the file) so the Portal and Log out buttons appear and return to Page 2:

    <script src="../../portal-bar.js" data-page="staffing"></script>

If the steps or rules of the tool changed, update its `stf1` to `stf5` topics in `mirage-companion-widget.js`.
Also update the tool's checksum in `tests/helpers/tools.js` (the supplied file, without that line).

## Tests

    cd tests
    npm install
    npx playwright install chromium
    npm test

`npm run test:unit`, `test:regression` and `test:integration` run one group.
`tests/fixtures/baseline.json` records how Page 1 and Mirage behaved before Page 2 was added.
