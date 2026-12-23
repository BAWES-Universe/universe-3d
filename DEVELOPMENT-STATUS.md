# Development status · 2026-10-03 16:27 UTC

## Current increment: independent audit corrections

The supplied friends-preview and feel/performance audits used `f534ad2`.
Reproduction for this increment starts from published development head
`92fc8b6b516d631162df683e3f8dffe6d46b720d`, which passed all fourteen jobs in
CI run `37112590941`. The operator RC remains `76b83c34`; no running deployment
is changed by this source work.

The first corrections repair missed-revocation recovery, the nonempty legacy
grant review panel, and keyboard ownership when opening Chat or focusing the
world. Actual missed-SSE testing destroys the existing socket, blocks retries,
revokes membership, then reconnects. The client now clears room authority and
private directory state, closes Build and retains a byte-exact exportable
draft. Nine missed-event and nine connected-revocation checks pass, including delayed
old directory responses and exact native draft exports. All four ordinary
retained-reconnect/Silent replays pass too. No browser page exceptions were
recorded. The combined source passes 1,376 CPU/API tests with the same historical
skip, 294 syntax checks and build. Its five native input-ownership checks pass
again; full remote CI is pending.

Legacy review passes seventeen real-service Places browser checks and eleven
hierarchy/migration API checks; no backend permission rules changed. Five
actual-game input checks and all eighteen social browser regressions pass for
desktop composer focus, touch non-text focus, retained drafts, intentional
world movement and visible native keyboard focus. The focused arrival/typing
unit and HTTP set passes 207 checks. The full remote regression run is pending.

Short-screen editor layout, render-resolution/text scaling and static delivery
are separate fixes under verification. Whole-scene concurrent editing still
conflicts; `docs/collaborative-editing-plan.md` is a proposed proper operation
protocol and merge workflow, not implemented functionality. The findings and
evidence boundaries are tracked in `docs/external-audit-followup.md`.

## Prior increment: native named arrivals (separate development work)

Room editors can mark rectangular areas as named or default arrivals and choose destination entries on item/area doorways. The server authorizes the committed action and destination, chooses a collision-safe bounded landing, and returns one accepted pose plus placement identity. The client integration carries that authority through movement, reload, same-room travel and history; ordinary shared links choose an entry without granting private access. Arrival landing suppresses automatic doorway loops until the person leaves that area. This is a native adaptation of the pinned inline start/exit contracts, not Tiled import or infinite-world support.

The operator release candidate remains `76b83c34cb2d461523ccb1b3b065c3030104fd28`, all thirteen jobs green in CI run `37104145211`. It excludes named arrivals. This development increment does not change that deployment pin, activate providers/media, or establish operator deployment.

The final integrated source passes 1,370 CPU/API tests, zero failures and the same historical skip; all 291 source files pass syntax checks. Build, package startup/static serving and Dockerfile-copy reconstruction pass. All five new browser suites pass on the final bundle: native editor/markers/Share, twelve actual travel flows and four actual reconnect flows. They cover held newer scene/revocation, failed automatic doorway recovery, exact accepted placement/history, retained dirty Build and iframe/form/focus, and immediate committed Silent/media denial during held resume. The media fixture uses inert JavaScript audio tracks, not real device capture or AV packets.

The existing separate-login observer and same-cookie/touch regressions also pass on this exact final bundle, including 320px portrait and short landscape. Both replays report unchanged source/bundle hashes and zero page exceptions. Every default groupplay assertion remains in CI. The source checkpoint is published as `60b1ce5001d9d3ddb5f5cc24d1c65b2870b9904a`; its CI findings and correction status are recorded below. Initial bundle SHA-256: main `cc19596ea337790da2bf53793326eff5a21fd621ef8d5eda98579f43a248c57d`, CSS `26e371387d5773ab891e0db08c83a2184b8be16238a41c6b718cbe3c4695039c`. See `docs/NAMED-ARRIVALS.md`, `docs/named-arrival-authoring.md` and `docs/ARRIVAL-INTEGRATION-STATUS.md` for the precise boundary.

### Arrivals CI corrections

The initial published arrival head `60b1ce5001d9d3ddb5f5cc24d1c65b2870b9904a` exposed three failures. One authoring fixture still filled the destination as text after it became a native selector. A real typing regression consumed transport hello before the server-clock consumer; the correction restores normal event fan-out after arrival fencing and keeps the clock through authority-only resets while clearing activity and recipients. The observer fixture sampled one zero-speed frame while following could still resume after a late leader update. A controlled delayed-update replay reproduced its false failure while the actual entry preserved the current pose and identity.

The corrected observer case pauses through native Chat, waits for a stable acknowledged pose, and verifies exact HTTP pose/admission preservation alongside the original movement and lease assertions. Every default groupplay assertion remains enabled. This is a test precondition correction, not a change to movement or admission authority.

The combined selector/typing source passes 1,371 CPU/API checks with the existing historical skip, syntax and build. All four authoring suites pass on the original published runtime with the selector interaction corrected. All four Nearby suites pass on the repaired runtime, including unchanged first-input deadlines and a new actual reconnect case. The corrected observer, same-cookie secondary-session and compact-touch replays all pass, with zero page exceptions and unchanged source/bundle hashes in their recorded runs. Remote full CI remains pending for the combined correction. Repaired main bundle SHA-256: `6b14ab7cb4a8e7c3e8934f1380e2540f56a4777ef19b15583b4586df2f1af2f1`; CSS remains `26e371387d5773ab891e0db08c83a2184b8be16238a41c6b718cbe3c4695039c`. The operator release pin remains `76b83c34cb2d461523ccb1b3b065c3030104fd28`.

### Native consent and movement readiness

Correction head `61644240fb91854de449a7de4f4f3cba7d7323f8` passed twelve CI jobs, including Nearby and authoring. Two remaining native fixtures relied on elapsed time: the next consent case inherited an invitation that could expire after thirty seconds, and the doorway case treated equal-duration W/S holds plus an old toast as evidence of exit/re-entry.

The consent cases now retire any previous invitation and create their own through native controls. A focused replay observes both earlier invitations expire naturally, then verifies fresh Decline/Ignore/F and held-Enter Accept behavior. All seven checks pass; production expiry remains thirty seconds, every original default assertion remains, and the earlier observer preservation block is unchanged.

The doorway fixture now measures actual boundary crossings while holding native keys and waits for a fresh area-triggered denial response. All twelve flows pass normally and with tenfold CPU throttling; exact request counts and post-denial suppression remain. The exact remote count failure was not reproduced locally: three old-timing probes passed, but one depended on braking drift to finish only 0.008 units inside the region. The corrected test removes that timing assumption and records the measured positions.

These changes affect two browser tests and this status only. Runtime is unchanged from `6164424`; full exact-head CI remains pending for this follow-up. The operator release pin remains `76b83c34cb2d461523ccb1b3b065c3030104fd28`.

## Prior increment: mobile away media privacy

The source-pinned PR610 adaptation uses independent mobile/desktop microphone preferences and page visibility rather than focus. Mobile/iPad/Android starts with keep-microphone-away off; desktop retains the native default on. A hidden page enters away only without a recognized conversation, including when the last conversation ends. Away stays latched until visible. The policy derives conversation state from all-member bubble authority where enabled and the existing authorized media graph otherwise; zero WebRTC peers does not establish absence. Actual live-session authority is explicitly unsupported.

Away stops owned tracks and retires pending capture. Returning can restore only mic/camera intent suspended by this same lifecycle, after fresh current policy and a browser permission state of granted. Manual off, room/account/admission replacement, Silent/denial, revoked consent, policy failure and disposal cancel that intent. Screen sharing always needs a new click. Unsupported permission inspection requires an explicit device click instead of opening a prompt automatically. Connection details exposes the browser-local setting with native keyboard/touch controls.

The combined source passes 1,269 CPU/API tests with zero failures and the same historical skip, all 273 source syntax checks, build, package startup/static files and Dockerfile-copy reconstruction. All eight media browser suites pass, including the new privacy fixture, existing Silent/ICE/lifecycle fixtures, actual-game Silent/freshness flows and native scoped SDP/signaling teardown. The new privacy fixture uses injected visibility/permissions/media and denied physical capture; these results do not establish real phone, camera, microphone, call, relay or SFU operation. The existing optional membership configuration stays unchanged. Detailed source semantics and remaining physical-device acceptance are in `docs/mobile-away-privacy.md`.

Final integration bundle: main `6536741f76ff85831c149bb92a0206a52805e369da7aa56732ea39e4e83be9f0`, CSS `0161fac62f8d2def9477dca4755d9b0062df661dcb4ba11a7e821969e690a93d`. This checkpoint is published as `76b83c34cb2d461523ccb1b3b065c3030104fd28`; all thirteen exact-head CI jobs passed. It remains the frozen operator release candidate. The later named-arrival integration exposes the optional admission identity seam in a separate increment.

## Prior increment: participant locks and consented following

An admitted bubble participant can lock/unlock that conversation and invite its other participants to follow. Each recipient explicitly accepts or declines. Stop halts locally immediately and requests authoritative cleanup; a newer server-confirmed Stop survives a lost HTTP acknowledgement. Ignore invitations is saved per account on this device and reapplied on admission. Room ownership grants no control over someone else's bubble. F is the source social-follow shortcut, with Shift+F reserved for camera follow; pending incoming consent does not make F accept or dismiss it.

Accepted followers use collision-aware movement and exact world-motion facing, with ordinary paths taking precedence. Editor, typing, dialog and focus interruptions pause motion; fresh current authority is required before resuming. A single accepted connection controls movement. Sibling sessions receive the current pose and may Stop, without acquiring a movement lease. Lock-only changes retain separate media/text revisions. This path depends on explicitly configured all-member membership and remains disabled by default. It starts no microphone, camera or provider.

Final CPU/API verification passes 1,219 tests with zero failures and the same one historical skip; all 268 source files pass syntax checks. Build, package startup/static files and Dockerfile-copy reconstruction pass. Authority has 37 focused HTTP/SQLite/SSE cases and 25 independent boundary checks; the client has 54 protocol checks and motion has 26 focused/existing checks. These counts overlap and do not represent feature completion.

Seventeen distinct actual-game behavioral scenarios pass across recorded runs on the same JavaScript bundle, with zero page exceptions. They include participant/outsider lock boundaries, named consent and text/IME safety, source F/Shift+F ownership, real movement/facing/collision, immediate Stop with lost acknowledgement, Chat/Build/dialog pause and fresh rearm, controlled older-GET/newer-SSE and aborted-GET retry, room/access revocation, separate-session and same-cookie observers, and 320×568/568×320 native touch. Two early runtime races were reproduced and corrected; later cleanup and same-process browser-bootstrap harness issues are explicitly distinguished. The subsequent exact-head CI completed the default all-scenario run successfully; the default suite retains every assertion.

The final visual follow-up preserves source coral Stop backgrounds under hover/press, keeps text contrast above 4.5, avoids a transparent background interpolation when Stop first appears, and uses native Roboto. Eleven native component checks and five touch layouts pass. The corrected actual-game touch replay verifies readable Stop, native Ignore/Lock/Accept/Stop and reachability on both compact dimensions. The unchanged JavaScript SHA-256 is `219468f3985d6e24243552f64d1bf756810ff4693bb694f4343f4b9cf85f6e93`; final CSS is `47199705d14c181248baf7c08317483b2efa3e4ae2e63a85dbee2288b80a0971`.

Source checkpoint `d33179823b649f9fd7893d5545ce50058306fd66` is published. Its initial CI passed eleven jobs and failed two test contracts: an older framing fixture still used F for camera follow, and the group helper tried a covered Explore button after successful moderation had already opened Places. The scoped corrections preserve their assertions; all 29 framing/picking/resident regression checks pass. The five-file correction is published as `f534ad2b19bc6cda9cb64b0f7e567930d724810b`; all thirteen exact-head CI jobs passed in run `37103103927`. Exact scope, source pins and remaining gaps are in `GROUP-PLAY-CONTRACT.md`, `server/PROXIMITY-CONTROLS.md`, and `FOLLOW-MOTION.md`. No live configuration, device capture, relay/provider or deployment was performed.

## Prior increment: usable embedded content windows

Existing room-content windows now resize with a 48px native handle or keyboard steps, and maximize/restore when the measured game canvas is at least 1024px wide. The same iframe, unsent form, tabs and underlying Chat remain mounted. Presentation changes add no history entries or authorization calls; explicit Return, Close, room exit and revoked actions still dispose content, and later history reopening reauthorizes. The pinned design source is PR609 merge `9a68beea975560480c2c4dd3f23aeb50ef6f330b`, not evidence of deployment.

Maximized content makes covered controls inert and yields to real higher dialogs, Quick actions and Express. Native focus boundaries handle Tab leaving a cross-origin frame, where parent key handlers cannot see the event. Enter activation retains its UI origin through keyup, so normal or held Enter can close Return/Close controls without reopening Express after canvas focus returns; a fresh world Enter still works. Covered Chat retains its draft and cursor, counts incoming messages unread, and stops Nearby typing until fresh input. Six existing dock window triggers now use neutral open styling and accurate `aria-expanded`; Build and camera modes retain their enabled gradients. `CONTENT-WINDOWS.md` and `WINDOW-CONTROL-STATES.md` describe the exact scope.

The integrated tree passes 1,110 CPU/API tests with the same historical skip, 259 syntax checks, build, package startup/static checks and Dockerfile-copy reconstruction. All ten new actual-game scenarios, all eleven unchanged content-history scenarios and all five unchanged Express scenarios pass on the final bundle, with zero page exceptions. Ten native window-component cases also pass. Exact iframe identity, draft, history and authorization counters are checked through pointer resize, native keyboard, cross-frame Tab in both directions, real Room SSE unread, higher dialogs, 1023/1024 resize and CDP touch/cancellation. The 320px portrait and 844px landscape captures keep controls reachable, opaque ink headers and no obsolete map-framing warning. Social and Nearby typing fixtures each pass eighteen cases, including covered-state handling. The new `windows` CI group exercises these modules, Social and the actual game; existing groups remain present.

Final main bundle: `2979ba0181c69ca0441e999a1fce013a09e31e59e0bc81e120a84c75e78e6430`; CSS: `6cae2c2c7c625ffffb5cf28eb31f88d902971d2966d1ccacbd3bb0637b8407ad`. This increment is published at `2331886fd92f27bf3a3ff5a80e599dbf21d40189`; all twelve exact-head CI jobs passed in run `37095503538`.

This is a bounded adaptation of working content windows. The source Orbit shell, its full toolbar layout and per-device bar preference, provider embedding acceptance, physical devices and deployment remain separate. Current remote baseline is the windows commit `2331886fd92f27bf3a3ff5a80e599dbf21d40189`, with all twelve exact-head CI jobs green. No live configuration or credentials changed.

## Prior increment: bounded cut-surface construction

Sparse terrain now builds the cut base grounds and decorative boxes directly into bounded geometry buffers. The previous renderer already merged compatible surfaces into few final draw calls, but first constructed thousands of temporary meshes. On the same valid 200×200 scene with 4,096 separated stone cells, constructions drop from 5,276 to 307 and peak live meshes from 5,255 to 289. Final geometry stays 26 meshes, 25 draw calls and 61,473 vertices. A shared-host diagnostic measured 959ms versus 200ms synchronous construction; this is one controlled fixture, not physical-device or production capacity evidence.

The terrain path caps merged buffers at 60,000 vertices. No material art, water behavior, resolution, collision or scene schema changes. Original and corrected 1280×900 captures differ in 13 of 1,152,000 pixels; the measured mean absolute channel difference is 0.000042. Legal sparse garden/studio/night fixtures, contiguous mixed materials and repeated paint/erase all pass resource and geometry checks. Existing alpha picking, nonzero camera framing and creator pause/resume regressions pass in the isolated source proof.

Fresh combined integration passes 1,099 CPU/API checks with the same historical skip, all 250 source syntax checks, build, package startup/static files and Dockerfile-copy reconstruction. All 6 native DPR2 mouse/touch cases and all 7 actual terrain authoring scenarios pass after combining this correction with the compact-toolbar fix. Final main bundle: `1631e855e2731ce43de30a99e4901a551cdd1e14215b6a0ea5b85bf9d8c5aff7`; CSS: `ef875f413264efc3b973c311654b1dc5fe3958204a28832cb5972c8f5904aa9e`.

The compact-toolbar correction is published at `d238342b15acd6eac588d67fe11a56974678972f`; all eleven exact-head CI jobs passed. The construction correction was published as `6e9b710f437f080617bcbbd812915eac045e5121`. Its exact-head CI passed ten jobs and exposed a fixed-duration native movement precondition; test-only correction `a72fcd30761822243d28ab15a831c2632fed4427` waits for actual movement and twelve rendered collision frames. The unchanged runtime passes all seven terrain flows normally and under a labeled 1700ms frame-delivery delay. The old harness reproduced its stationary failure under that delay; CI’s exact scheduling trace was unavailable. No deployment or live configuration changed.

## Prior increment: native terrain workbench

The terrain checkpoint was published as `65f2a3e3531f49fb2899f4cf88095b2bdfa7b99e`. Its exact-head CI passed nine jobs and exposed two compact-layout regressions: the 320px toolbelt gained a third row, and an unnecessarily raised palette obscured the initial 1000px/DPR2 selection fixture. The focused correction moves Room settings beside Done, keeps 12 toolbelt controls in two rows with 45.5px minimum width at 320, and restores the medium palette offset to 701–850px. Both original regression suites pass unchanged; an additional eight-case native toolbar fixture covers reachability, target sizes, Terrain→Custom→Save and keyboard Room access. The 14 terrain editor fixture cases also pass. The compact-toolbar correction is published as `d238342b15acd6eac588d67fe11a56974678972f`; all eleven exact-head CI jobs passed.

Build now paints snapped rectangles of grass, soil, stone, wood or water. Appearance and blocking are explicit; water starts blocked, with no swimming. Restore base removes authored cells and restores the original paving/ground/planting. A straight wall stroke creates an ordinary wall that remains selectable, movable and rotatable. Pointer previews do not mutate the scene; one completed stroke is one undo transaction. Keyboard sizing, native focus/activation and touch/camera cancellation use the same editor path.

The sparse versioned ground layer fits the existing room scene/CAS save, with a 4,096-cell budget and existing scene JSON limits. Full room editors can paint; scoped personal-space grants remain object-only. New terrain and changed wall blockers reject occupied positions and protect arrival without moving people. Player movement/click paths and resident navigation share the cells. A rejected occupancy save now displays its actual cause while keeping the retryable draft; a genuine revision conflict retains normal recovery. Build Enter is consumed before Express keyup handling.

Authored patches replace affected baked scenery cleanly. Water animates a shared procedural texture; the 4,096-cell renderer fixture uses five terrain surface batches. Erasing restores the legacy composition, and worlds without terrain retain the original path. This is a requested native 3D extension informed by pinned source layer/collision contracts. It does not implement Tiled import, elevation, swimming, streamed chunks, uploaded terrain textures or the primitive workshop. Water currently reads as a flat animated painted surface; shoreline transitions, depth and rounded edges remain visual improvements for a later increment. See `TERRAIN-WORKBENCH.md` and `docs/terrain-contract.md`.

Final local aggregate passes 1,096 CPU/API tests with the same historical skip; all 249 source files pass syntax checks. Build, package startup/static files and Dockerfile-copy reconstruction pass. Final browser verification passes 14 native editor cases, 9 renderer cases, 7 actual two-client/desktop/touch scenarios, 3 native full-shell Enter lifecycle checks and all 5 existing Express full-shell cases, with no page exceptions. The final main bundle is `e689c2fed2f185b13473ff3ee05a151015ff2f5077d5e8e2db6e96b4365d4c2d`; CSS is `9d41f047b3c38bfef73d0fca935d57e05ba794c8bfddc8f582e1923515f84b00`. Headless software-WebGL, fixture query/draw counts and emulated touch do not establish physical-device performance or production capacity.

Baseline `b733ab2c532e31e7eb99f315eebd8b5b9b32aa62` passed all ten exact-head CI jobs. Terrain source is published; the compact-layout correction above addresses its two CI failures. No deployment, live configuration or credential changes were made.

## Prior increment: ephemeral human Nearby typing

Optional Nearby text now shows live human typing in the current ordinary bubble. Fresh input or IME activity starts a bounded per-stream lease; focus, restored drafts, reopening or reconnecting do not. No draft body, history row, unread count, replay or text receipt is created. Mic consent remains independent. Room-muted members can still receive typing, while their own outgoing typing stops. Personal blocking, bot/script typing and named-meeting typing remain separate gaps.

The server validates the current source and each captured recipient at delivery, preserves sequence high-water marks through stop/expiry, bounds state and quotas, and cleans up on session/room/authority changes. Same-account tabs aggregate without one stop erasing a sibling. The client uses an SSE server-time anchor plus monotonic time so device clock skew cannot suppress or extend indicators. A stale text acknowledgement cannot clear newer activity or replace a newer draft. The status line preserves native focus, cursor, transcript and layout. See `NEARBY-TYPING-CONTRACT.md` and the immutable source links in `NEARBY-TYPING-SOURCE.md`.

Final local aggregate: 1,059 CPU/API passes and the same one historical skip; all 238 source files pass syntax checks. Build, package startup/static files and Dockerfile-copy reconstruction pass. The final combined Nearby browser run passes all 27 native fixture cases and 13 actual-shell scenarios. It includes two clients with opposite 60-second device clock offsets, native keyboard/IME and doubled-text touch layouts, late text acknowledgement, room travel, and a real 12-second lost-stop expiry. The server suite also verifies muted-recipient start/renew/stop and sender-mute cleanup. All browser runs report no page exceptions. The final bundle hashes are main `b08e2a671b0399f05eeef89c6524efe9b496f2bd0d80df111273d5d1f7aae312`, CSS `cd4b8a966c37a65e3b9419ceb7cd25e89efb9ac109bf4c19d1da1e2361bd4f53`. No physical-device, successful AV packet or whole-source-contract certification follows from these checks.

Baseline `71800a575aec7113c3de3de9c3f4003cf8d1c72c` passed all ten exact-head CI jobs. Typing was published as `b733ab2c532e31e7eb99f315eebd8b5b9b32aa62` and passed all ten exact-head CI jobs. Optional membership/text stay off until explicitly configured, and no live host, environment or credential changed.

## Prior increment: bounded Nearby context refresh cost

Nearby context refresh now captures membership once per room, completes that room before capturing another, and rereads each accepted session and its ACL. Fresh text submission and recipient checks immediately before body emission are unchanged. Nested refresh, retirement, registration or close invalidates an older metadata refresh; failed/stale batches clear affected context instead of reusing prior authority. This changes synchronous metadata work, not cached message authorization.

Real local HTTP/SQLite/SSE checks at 6, 20 and 50 accounts show that Nearby adds N membership session enumerations per presence update, replacing the prior N² overhead. Text-on total Store.all calls fell from 47/425/2,555 to 17/45/105. Bounded server-handler medians fell from 11.4/54.2/309.8ms to 9.1/30.6/92.5ms on the shared local host. Other handler work remains costly; these measurements do not establish production capacity. The exact fixture and limitations are described in `PROXIMITY-TEXT-CONTRACT.md`.

The isolated exact-source aggregate passes 952 CPU/API checks with the same one historical skip. Syntax, build, package startup/static files and Dockerfile-copy reconstruction pass. Final integrated Nearby browser regression passes all 11 module-native and 7 actual-shell scenarios, including doubled-text native touch. The frontend bundle is unchanged. This refresh correction was published as `71800a575aec7113c3de3de9c3f4003cf8d1c72c` and passed all ten exact-head CI jobs.

Baseline `70aa4377cbaf913d6f20270f1e96f19f3c3b8f77` passed all ten remote CI jobs. At that baseline, optional membership/text were off unless explicitly configured; no live values or credentials changed.

## Prior increment: explicit optional process configuration

The standard entry point can now read `UNIVERSE_PROXIMITY_CONFIG`. Explicit off omits both factory options and preserves the legacy path. When this increment landed, an absent variable did the same; it now enables bounded native defaults. Enabling membership requires every policy value, with real JSON booleans/numbers and no unknown or duplicate fields. Nearby text can be enabled only with membership. For a custom policy the reader fills in nothing. With the variable absent it selects source defaults: cap four, threshold four and scale one. These are not claims about any deployed setting; see `PROXIMITY-RUNTIME-CONFIG.md` for field meanings and bounds.

Invalid configuration fails before database creation/mutation or socket binding, and errors omit raw submitted values. The reusable server factory still ignores ambient configuration. Existing Host/Origin/TLS, login-only mode, ICE configuration and media consent keep their separate contracts. No environment file, host, credential or running service was changed.

The 26 focused reader/process tests pass in the integrated tree. The final aggregate passes 926 CPU/API tests with one existing historical skip; all 230 source files pass syntax checks. Build, package startup/static files and Dockerfile-copy reconstruction pass. There is no frontend runtime change in this increment, and the built JS/CSS match the preceding Nearby checkpoint. The preceding Nearby checkpoint `b56e7bf09c7e59931dea8386e7e906af4d099fc1` and configuration checkpoint `70aa4377cbaf913d6f20270f1e96f19f3c3b8f77` each passed all ten exact-head remote CI jobs.

## Prior increment: live Nearby text independent of media consent

Nearby is a separate mode in Chat, backed by the all-member bubble authority. Microphone consent and the P2P threshold do not select its recipients. The opt-in server relays plain text only to the captured, currently authorized bubble sessions, with server-derived name and saved 3D appearance. Each stream receives its own freshness envelope; another tab sharing the same cookie can receive a labeled own-account copy. The origin gets a verified acknowledgement, rather than an optimistic delivery claim.

Received and acknowledged rows, unread state and drafts remain in this browser tab only. Leaving retains a read-only stay. Reconnection recovers no missed messages and never automatically sends a draft. Full reload or account change clears local Nearby history. Room chat/DMs and avatar Express retain their separate behavior. See `PROXIMITY-TEXT-CONTRACT.md` for the precise adaptation and `PROXIMITY-TEXT-SOURCE.md` for immutable source citations and remaining gaps.

Activation is explicit: `createGameServer({proximityMembershipConfig, proximityTextConfig:{enabled:true}})`. At the factory both features remain off by default; the later process-configuration increment above supplies the same explicit factory options only after full validation. No deployed defaults, relay credentials, provider or SFU are configured by this source change. Named meeting/stage chat, typing, files, Markdown, bot text and Matrix/E2EE are outside this first Nearby slice.

Integrated CPU/API checks pass 900 tests with one existing historical skip. The focused server slice passes 33 HTTP/SQLite/SSE cases, and the client controller passes 38 checks. The Nearby module has 11 passing native browser cases; all 16 existing Social module checks also pass. The actual bundle passes six desktop flows covering two-browser microphone-off text, focus/keyboard/IME/Escape, room travel, real SSE disconnection without replay, inert rendering and reload clearing. A separate final touch replay passes 320px portrait and 700×320 landscape with every computed Nearby text size doubled. Native swipes reveal the composer and Send while Close remains reachable. Syntax, build, package startup/static files and Dockerfile-copy reconstruction pass. The final combined Nearby run passes all 11 native module checks and all 7 actual-shell flows on the final bundle, including the doubled-computed-text touch case. This earlier Nearby checkpoint subsequently passed all ten exact-head CI jobs. No whole source contract or physical-device/media-packet claim follows from these scoped checks.

Final local bundle: main `a3c86dc3406f694748b3c0c8a73cf7e6e64bac556203fbdf23660856e17eca9b`, CSS `6e4116d7c6653f69f38c3a20251ef2e9bf1118dab54e830d43d36bb4cf938adb`.

The durable baseline `f2f9b080ed778a105a87f15490aa439038b6f4bf` passed all nine remote CI jobs. It includes all-member proximity/client lifecycle, strict media freshness, native ICE/SDP probes and the one-file HUD readiness correction. Nearby and the optional process configuration are now published with exact-head CI green. The normalized parity inventory remains deliberately incomplete and certifies no whole source contract.

## Implemented and locally exercised

- Native 3D character creation and saved appearance, camera-relative movement, Shift2.5×, orbit/pan/zoom/follow, keyboard and touch controls
- Direct snapped building with preview, selection, drag, rotation, undo, persisted scenes and scoped permissions; sparse floor/water painting, restore-base and ordinary wall strokes
- Universe/world/room hierarchy, invitations and revocation; local room text/DMs and ephemeral Express
- Functional item/area actions, audio resource lifecycle, HTTPS content panels, protected documents and authored quest slices
- Atomic personal-space claim/transfer/assignment and full old/new object footprint authorization
- Room-scoped PNG definitions and immutable versions, searchable metadata, reversible archive/restore, protected image bytes, alpha-aware placement/picking and collision
- Local resident authoring, ordered patrol, collision-aware movement and permission-checked pause/resume/return
- Private resident tests with durable operation identity, explicit saved permissions, cancellation and uncertain-result handling; synthetic literal-loopback protocol only
- Exact Host/Origin/TLS-cookie policy, login-only public preview mode, offline account provisioning and Node24 persistent-volume files

Tests exercise explicit boundaries and failure cases. Counts overlap and do not represent a feature-completion percentage. No whole Universe source contract is certified by this status file.

## Current limitations

- No real relay or AI/MCP provider is configured. Native ICE configuration and SDP restarts do not prove relay allocation, a connected media path or AV packets
- The factory without options still uses the previous cap-four, opted-in graph. The process entry now enables all-member proximity membership and a compatible scoped client with bounded native defaults. No deployed cap/threshold/scale is chosen; meeting/stage topology and SFU handoff remain unfinished
- Issued TURN credentials are bearer credentials until relay expiry. Local revocation stops issuance/client use; it does not invalidate previously issued credentials at the relay
- One active media tab per account is supported. The existing recipient/signaling graph is account-based even though new credential issuance is session-bound
- Real device capture, physical-phone performance, network handover, operator-run Docker/proxy/TLS, backups and production capacity remain unverified
- Matrix/E2EE/federation, SSO, full quest programs, upstream owned-avatar entitlements, image pixel/geometry version editing, permanent definition deletion and collection import, persistent chunks, reusable primitive workshop, terrain elevation/custom materials and creator games remain partial or missing

The operator release candidate remains pinned to `76b83c34cb2d461523ccb1b3b065c3030104fd28` until separately updated. Source publication does not change the deployed revision or configure a relay.

## Next

1. Publish the independent named-arrivals development increment and verify its exact-head CI
2. Keep the operator release candidate pinned to `76b83c34cb2d461523ccb1b3b065c3030104fd28` unless separately updated
3. Confirm intended proximity cap/threshold/scale before activating the optional policy in an operator build
4. Complete operator-authorized real device/relay acceptance and safe hybrid SFU handoff
5. Continue larger world-creation and social-play parity gaps and port the next verified source control changes

The operator release candidate remains pinned to `76b83c34cb2d461523ccb1b3b065c3030104fd28` until separately updated. No deployment or running service modification occurred.
