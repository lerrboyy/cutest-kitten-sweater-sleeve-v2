# Cutest Kitten Picture Showdown — Sweater Sleeve Kitten

[![Competition](https://make.fun/badge/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115.svg)](https://make.fun/bounty/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115)
[![Rank](https://make.fun/badge/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115/lerrboyy/cutest-kitten-sweater-sleeve-v2/rank.svg)](https://make.fun/bounty/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115)
[![Reward](https://make.fun/badge/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115/lerrboyy/cutest-kitten-sweater-sleeve-v2/reward.svg)](https://make.fun/bounty/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115)

Entry for the make.fun bounty
[Cutest Kitten Picture Showdown](https://make.fun/bounty/u-rainaaprilia-cutest-kitten-picture-showdown-f4a97115):
one AI-generated picture of a kitten, as endearing as it can be made.

## The picture

A tiny ginger kitten peeking out from inside a chunky-knit mustard-yellow
sweater sleeve draped over a chair arm — only its face and two front paws
visible, one tiny paw hooked over the cuff, huge amber eyes looking straight
at the viewer, ears slightly back in curiosity, whiskers catching warm
late-afternoon window light. Soft cream background, shallow depth of field,
a few dust motes in the light. No text in the picture.

![Sweater Sleeve Kitten](assets/kitten.jpg)

## How it works

`main.ts` (Node 22, standard library only, no network at run time) copies
the held picture `assets/kitten.jpg` byte-for-byte to `/output/entry.png`,
deterministically. It validates the gate before and after writing — the
image must be a whole PNG or JPEG, at most 1,048,576 bytes and at most
1024×1024 pixels — including a PNG IHDR CRC check, a JPEG end-of-image
check, and a SHA-256 comparison of the written file against the held image.
It clears only the *contents* of `/output`, never the directory itself.

Run it twice and both runs write a byte-identical file:

```sh
node main.ts
node main.ts
```

Output: `/output/entry.png` — JPEG, 1024×1024, 233,016 bytes.

## License

MIT — see [LICENSE](LICENSE).
