# Research

Pages read on December 28, 2026. View counts are what YouTube showed that day. The videos themselves were not played, only their search results and channel pages were read.

## The method
- **But and so.** Trey Parker and Matt Stone of South Park: if the words between your beats are "and then", you have a problem; they should be "but" or "therefore". [David Perell's note on it](https://perell.com/note/but-therefore-rule/)
- **"Codebra".** The YouTube channels with that name have between 3 and 76 subscribers, so this is probably a mishearing of **Cleo Abram** (@CleoAbram, 9.45M subscribers). That is a guess. Her two chip videos that fit this style both open on "This is...": "This is An Organ on a Chip" (8.1M) and "This is A Heart on a Chip" (3.4M). Our first two lines do the same.

## GPU and chip videos that did well
| Video | Views | What it does |
| --- | --- | --- |
| Robert Elder Software, "How To Make A CPU" | 29M | 1 minute 40, builds it from a rock |
| Branch Education, "How are Microchips Made?" | 12M | 3D, inside the factory |
| Branch Education, "How do Graphics Cards Work? Exploring GPU Architecture" | 8.1M | 28 minutes, 3D, asks how many calculations a second |
| Ben Eater, "The world's worst video card?" | 7.1M | Builds one by hand |
| Cleo Abram, Jensen Huang interview | 6M | Interview |
| Branch Education, "How do Video Game Graphics Work?" | 5.4M | 3D |
| CNBC on Nvidia | 5.1M | Company story |
| Fireship, "Nvidia CUDA in 100 Seconds" | 2.5M | Fast and dense |

Recent 3D shorts that open on the card itself ("What's inside a graphics card" and the like) sat between 13 and 1,300 views. So this film builds from nothing, as the 29M one does, and opens on an eye. The card only appears once the viewer has seen why each part exists.

## Facts in the film
| Line | Source |
| --- | --- |
| 21,000 cores (21,760), 1.79 trillion bytes a second, 32 GB, 575 W, 750 mm² for the RTX 5090 | [TechPowerUp](https://techpowerup.com/gpu-specs/details.c4216), [Tom's Hardware](https://www.tomshardware.com/pc-components/gpus/nvidia-geforce-rtx-5090-review) |
| 16 memory chips | Own sum: a 512 bit bus at 32 bits a chip, 32 GB at 2 GB a chip |
| 8 million pixels, 120 times a second | 3840 x 2160 = 8,294,400 |
| The next pixel is colored before the light reaches you | Own sum: 8,294,400 x 120 is about 1 billion pixels a second, so 1 every nanosecond. Light covers about 1 foot in that time, and a screen is further away than that |
| Past 6 gigahertz it cooks itself | Intel's i9-14900KS tops out at 6.2 GHz (Intel newsroom). Overclockers have gone past 9 GHz with extreme cooling, which is why the line says "much past 6" |
| 32 of them do the same thing at once | [Cornell Virtual Workshop](https://cvw.cac.cornell.edu/gpu-architecture/gpu-characteristics/simt_warp), which calls the group a warp |
| More heat per inch than a stove burner | Own sum. A [GE 8 inch burner](https://products.geappliances.com/appliance/gea-support-search-content?contentId=18517) is 2,500 W, about 8 W per square centimeter. The chip is up to about 77 if all 575 W goes through it, so less in practice, but still far more |
| Hollow copper plate with water boiling inside | [How-To Geek on vapor chambers](https://www.howtogeek.com/809377/what-is-vapor-chamber-cooling/) |
| The same kind of math runs AI | [NVIDIA](https://blogs.nvidia.com/blog/why-gpus-are-great-for-ai) on AI as linear algebra. That 3D graphics is matrix math too is general knowledge, not from that page |
| 100,000 in a single building | [NVIDIA on xAI's Colossus](https://nvidianews.nvidia.com/news/spectrum-x-ethernet-networking-xai-colossus): 100,000 GPUs in one site in Memphis. "Building" is this script's word |

## Simplified on purpose
- A real core is not a press, and it handles one step of the math, not a whole pixel.
- The numbers in the sum are made up.
- The game is an invented picture drawn in code.
