# Changelog

## [0.4.9](https://github.com/theonly1me/yumekit/compare/v0.4.8...v0.4.9) (2026-12-18)


### Features

* **export:** add Ready video card, direct downloads, Cut preview SSE fix, and UI-aware AI rules ([#227](https://github.com/theonly1me/yumekit/issues/227)) ([69f63c1](https://github.com/theonly1me/yumekit/commit/69f63c12712fabd1c6d01cc961a027ca1402f3d4))

## [0.4.8](https://github.com/theonly1me/yumekit/compare/v0.4.7...v0.4.8) (2026-12-10)


### Features

* **media:** add Epidemic Sound MCP connector and start-page Settings ([#226](https://github.com/theonly1me/yumekit/issues/226)) ([0df6258](https://github.com/theonly1me/yumekit/commit/0df62585efafc352cda42e2a8c7046d336f133dc))
* **media:** fix a line of a voice, cut clips with hidden regions, draw a page as a still, and level a tightened voice ([#224](https://github.com/theonly1me/yumekit/issues/224)) ([2abb951](https://github.com/theonly1me/yumekit/commit/2abb9519541a5b4a0fe9c3bba5f91349510fdf4c))

## [0.4.7](https://github.com/theonly1me/yumekit/compare/v0.4.6...v0.4.7) (2026-12-07)


### Features

* **media:** fit a clip to the words of a voice ([#223](https://github.com/theonly1me/yumekit/issues/223)) ([25ea721](https://github.com/theonly1me/yumekit/commit/25ea721cb253680100008e12e2e60c56724b8fc4))
* **render:** warn about covered text, cut-off parts, and caption-only frames at clip edges ([#219](https://github.com/theonly1me/yumekit/issues/219)) ([2024fbe](https://github.com/theonly1me/yumekit/commit/2024fbe27806a4b98317208fa8bdb6567ec733ab))
* **scene-kit:** add marks that belong to their target ([#221](https://github.com/theonly1me/yumekit/issues/221)) ([cb065df](https://github.com/theonly1me/yumekit/commit/cb065dfc8269dcd0d8b6cb0f8fee9b765849721e))


### Bug Fixes

* **harness-mcp:** match narration to the script across number, symbol, and joined-word forms, and name the words that differ ([#222](https://github.com/theonly1me/yumekit/issues/222)) ([e8ddfb5](https://github.com/theonly1me/yumekit/commit/e8ddfb5cd86bd331ec828c17fbc638b75fb008a3))

## [0.4.6](https://github.com/theonly1me/yumekit/compare/v0.4.5...v0.4.6) (2026-12-06)


### Features

* **engine:** show the work of an agent outside the editor in its chat, with tell_person for its reasons ([#218](https://github.com/theonly1me/yumekit/issues/218)) ([bfa9b42](https://github.com/theonly1me/yumekit/commit/bfa9b427f612eab88d1818e675d82e481a4e66cd))
* **harness-mcp:** add set_captions for short styled captions on the words of the voice ([#217](https://github.com/theonly1me/yumekit/issues/217)) ([cfaf521](https://github.com/theonly1me/yumekit/commit/cfaf521e632e063dbdc1929adc034b6a86b7a9be))
* **mix:** set the depth of ducking, measure each track, and tighten a voice ([#215](https://github.com/theonly1me/yumekit/issues/215)) ([ff01049](https://github.com/theonly1me/yumekit/commit/ff0104902c5326550a1c2fd289c29acbdad56347))


### Bug Fixes

* **harness-mcp:** give scene code for named scenes, check music with no story plan, and hide consent banners in page captures ([#214](https://github.com/theonly1me/yumekit/issues/214)) ([4d4efa2](https://github.com/theonly1me/yumekit/commit/4d4efa2c2fcbb5e9a199c93004fc2912ee21dbf3))

## [0.4.5](https://github.com/theonly1me/yumekit/compare/v0.4.4...v0.4.5) (2026-12-06)


### Features

* **harness-mcp:** edit parts of many scenes in one call and preview any time of a scene ([#209](https://github.com/theonly1me/yumekit/issues/209)) ([a9ba849](https://github.com/theonly1me/yumekit/commit/a9ba84929f069830d850be2b0a24480b1aa0ea50))
* **media:** load word timings from a file, fade audio clips, and report loudness and missing credits ([#210](https://github.com/theonly1me/yumekit/issues/210)) ([23fd533](https://github.com/theonly1me/yumekit/commit/23fd533dc33046f638ffba6a4744f0c4aed943c8))
* **release:** ship the agent skill and its guides in the npm package ([#211](https://github.com/theonly1me/yumekit/issues/211)) ([4fe11c2](https://github.com/theonly1me/yumekit/commit/4fe11c286dff2dc5f21633854926deaf0aa2f947))


### Bug Fixes

* **scene-kit:** start each flash on full white and pick word cues after a time ([#208](https://github.com/theonly1me/yumekit/issues/208)) ([d9b032b](https://github.com/theonly1me/yumekit/commit/d9b032b2b44adc1a035b2ef40a4fa3e2be332c4f))

## [0.4.4](https://github.com/theonly1me/yumekit/compare/v0.4.3...v0.4.4) (2026-12-05)


### Features

* **harness-mcp:** capture pages, cut out subjects, import public domain pictures, duck music, and write credits ([#205](https://github.com/theonly1me/yumekit/issues/205)) ([8bb3de8](https://github.com/theonly1me/yumekit/commit/8bb3de8622ab6ae2a7b3959698d431c0f51ce073))
* **media:** make narration in the ElevenLabs voice of the person through their connector or a key ([#200](https://github.com/theonly1me/yumekit/issues/200)) ([879fb24](https://github.com/theonly1me/yumekit/commit/879fb2428e8c92d088cc5ad0eb52c47969f9e330))
* **media:** record the origin of music that the lead downloads from a connector of the person ([#199](https://github.com/theonly1me/yumekit/issues/199)) ([8890d98](https://github.com/theonly1me/yumekit/commit/8890d985f453911f62a765f4420e271cdc6136fc))
* **scene-kit:** time code scenes to the narration words and add overlay parts ([#204](https://github.com/theonly1me/yumekit/issues/204)) ([b423d2a](https://github.com/theonly1me/yumekit/commit/b423d2ac11a91e422c2d550c8a014822a1226663))

## [0.4.3](https://github.com/theonly1me/yumekit/compare/v0.4.2...v0.4.3) (2026-12-04)


### Bug Fixes

* **editor:** play the preview sound and move the playhead on one sound clock ([#197](https://github.com/theonly1me/yumekit/issues/197)) ([7c538b4](https://github.com/theonly1me/yumekit/commit/7c538b45c85e86eaf829c594273afb2ba2992f96))
* **tools:** take the Codex picture at the path that Codex names when the thread folder has none ([#195](https://github.com/theonly1me/yumekit/issues/195)) ([77de1f9](https://github.com/theonly1me/yumekit/commit/77de1f97010aef9770d9220c69aaaa6e1e1d11e6))


### Performance Improvements

* **render:** draw a video on up to 4 pages at once and remove unused frame caches ([#198](https://github.com/theonly1me/yumekit/issues/198)) ([8d12913](https://github.com/theonly1me/yumekit/commit/8d129134fac7f2a469d9534a9d6fed3490b64293))

## [0.4.2](https://github.com/theonly1me/yumekit/compare/v0.4.1...v0.4.2) (2026-12-02)


### Bug Fixes

* **editor:** fix the findings of the 0.4.1 dogfood and keep the prototype in line with the editor ([#192](https://github.com/theonly1me/yumekit/issues/192)) ([0338984](https://github.com/theonly1me/yumekit/commit/03389848eb124b4bc4b51f4eb7a22bfe18d0b684))

## [0.4.1](https://github.com/theonly1me/yumekit/compare/v0.4.0...v0.4.1) (2026-12-02)


### Features

* **editor:** finish the Board and the Cut with Compare, Suggestions, Watch and Restore, clip notes, track roles, shot looks, and a phone Board ([#160](https://github.com/theonly1me/yumekit/issues/160)) ([7ea6b8f](https://github.com/theonly1me/yumekit/commit/7ea6b8f67b9b091d0388fcb7fd244fb28e83c766))

## [0.4.0](https://github.com/theonly1me/yumekit/compare/v0.3.0...v0.4.0) (2026-12-02)


### Features

* **editor:** list the media of each chapter with discard and restore, and show draft clips apart from finals ([#158](https://github.com/theonly1me/yumekit/issues/158)) ([6ce6c87](https://github.com/theonly1me/yumekit/commit/6ce6c87386d083774fa9d629ceb546f759f0eb91))
* **editor:** mark ranges in a review, show the lead's newest change on the timeline, and list the History of the Cut ([#157](https://github.com/theonly1me/yumekit/issues/157)) ([0351f9d](https://github.com/theonly1me/yumekit/commit/0351f9d6768d69cc6197222e5bf68ed01af612ed))
* **editor:** show the Board with chapters, every version under its shot, and names that change in place ([#155](https://github.com/theonly1me/yumekit/issues/155)) ([140669b](https://github.com/theonly1me/yumekit/commit/140669b894bc05b1a361223ed6b69936d686bfbb))
* **editor:** split and crop clips in the Cut, zoom the timeline with the wheel, and focus one chapter ([#156](https://github.com/theonly1me/yumekit/issues/156)) ([99e31b7](https://github.com/theonly1me/yumekit/commit/99e31b74881e953e0647c68e7a5ebb8dff3d74ad))
* **project:** add shot names, chapter prose, and a shot lock that the AI cannot change ([#153](https://github.com/theonly1me/yumekit/issues/153)) ([3273b58](https://github.com/theonly1me/yumekit/commit/3273b58d30de05bb321e25b76281963bc3060d72))
* **prototype:** add the seventh pass with one cut, notes, and a real editor ([#150](https://github.com/theonly1me/yumekit/issues/150)) ([4e0e173](https://github.com/theonly1me/yumekit/commit/4e0e173ebe4b9de97a75bd55dcf1aefd6e842084))

## [0.3.0](https://github.com/theonly1me/yumekit/compare/v0.2.0...v0.3.0) (2026-12-01)


### Features

* **editor:** choose lead models, revisit takes and export each platform in its own shape ([edd63f7](https://github.com/theonly1me/yumekit/commit/edd63f70faa660d7ce25f2d51851522883c33ba7))
* **media:** add the full BeatAPI video catalog ([#146](https://github.com/theonly1me/yumekit/issues/146)) ([5906aa2](https://github.com/theonly1me/yumekit/commit/5906aa2577fe3c2a423d4e6fe8cc10468860c05e))
* **tools:** use stored gateway keys across providers ([#147](https://github.com/theonly1me/yumekit/issues/147)) ([b322d9e](https://github.com/theonly1me/yumekit/commit/b322d9e7030afdc327b09a37116c3d7cbd2fb125))

## [0.2.0](https://github.com/theonly1me/yumekit/compare/v0.1.1...v0.2.0) (2026-11-30)


### Features

* **brain:** let the lead use the agent program's own tools, and ask the person when it needs permission ([#126](https://github.com/theonly1me/yumekit/issues/126)) ([a83f670](https://github.com/theonly1me/yumekit/commit/a83f670d29dd72b5b1a8010594152e09f7f726d1))
* **critic:** classify review pictures with decision models ([#142](https://github.com/theonly1me/yumekit/issues/142)) ([e7efeee](https://github.com/theonly1me/yumekit/commit/e7efeee78856420636b1405a767eb745126c298f))
* **media:** add BeatAPI and direct Grok Imagine video ([#135](https://github.com/theonly1me/yumekit/issues/135)) ([02fe685](https://github.com/theonly1me/yumekit/commit/02fe68565d309cb2445ef1f32c1ab2ada33839fa))
* **media:** add Sarvam AI speech with a user key ([#134](https://github.com/theonly1me/yumekit/issues/134)) ([be646e3](https://github.com/theonly1me/yumekit/commit/be646e3361dc81fa14bc61cf996d2b1363f432cc))
* **prototype:** add iPhone project navigation, exports, and settings ([#133](https://github.com/theonly1me/yumekit/issues/133)) ([d9c9945](https://github.com/theonly1me/yumekit/commit/d9c9945010c5e4a6196dcc92d4d3577802bd8fcb))
* **prototype:** add the iPhone film studio design ([#132](https://github.com/theonly1me/yumekit/issues/132)) ([0c5d021](https://github.com/theonly1me/yumekit/commit/0c5d021ae2ca1a3d6a31545687b564e1c7f6d968))
* **skills:** teach person prompts to name limbs and contact ([#136](https://github.com/theonly1me/yumekit/issues/136)) ([291b36f](https://github.com/theonly1me/yumekit/commit/291b36fc0c1d97c2d79f309f65d18b7c0f971cab))
* **tools:** use media gateways and vault references ([#143](https://github.com/theonly1me/yumekit/issues/143)) ([d0c7584](https://github.com/theonly1me/yumekit/commit/d0c7584c5c4b73493acd90388915d00aa141420b))


### Bug Fixes

* **editor:** follow the newest take, and export the film with its path when the cut is approved ([#131](https://github.com/theonly1me/yumekit/issues/131)) ([90e1823](https://github.com/theonly1me/yumekit/commit/90e1823d883b06a42c9c11841f76881620f6a519))
