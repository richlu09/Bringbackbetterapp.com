# Bringbackbetter
The community bringing generations together

## Community events on Cloudflare Pages

Create a D1 database, apply `events-schema.sql`, and bind the database as
`EVENTS_DB` in the Pages project's settings. Add `EVENTS_ADMIN_TOKEN`
as an encrypted secret with a randomly generated access key of at least
32 bytes. Redeploy after configuring both bindings. Use a separate
database and access key for preview deployments.

Open `community-events.html` to submit an event. Open Organizer review
on that page and enter the access key to review pending submissions.
Share the key only with authorized reviewers. The private event planner
stores drafts in the browser and remains available at `events.html`.

## Web app release

The public app is installable from the homepage (Safari on iPhone, Chrome on
Android). The service worker caches only public static app files; event API
requests and organizer credentials are never cached. Public event submissions
require a 16+ and permission acknowledgement, and organizers can approve,
decline, or unpublish events. The personal planner and kindness checklist use
local browser storage only; planner JSON exports can be restored.

Public deployment checks: homepage, manifest, service worker and public event
API return successfully over HTTPS; signed-out organizer access returns 401.
For a full moderation smoke test, use a separate preview database and test
secret, submit a clearly labelled test event, confirm it is pending, approve,
check the public view in another browser, and unpublish. Do not use production
credentials in source or test fixtures.

This release does not collect money, offer member accounts, operate an
assistance fund, or represent an App Store/Google Play publication.
