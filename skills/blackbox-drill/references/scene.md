# Drawing the scene

The picture is yours. No template, no list of layouts. Two drills on two different things should not look alike.

## Show why it exists

Before how it works, the picture has to show what it is good for, with nothing opened. Put that in the scenery, with real values:

- the same start in two or three cases, and how each one ends
- or the trouble without it beside the calm with it: the mail that went to a customer, and the one that did not

If the picture only shows a path with stops on it, you have drawn the code and not the thing. Nobody who sees it can say why anyone made it. Black out only what is left to explain, between the cases and their results.

## Hold it together

- No part floats. Every one is touched by the story: something reaches it, and something leaves it or stays in it.
- If you show cases, follow each of them to its own end. A part that serves all of them has to touch all of them. A reader must be able to put a finger on one start and arrive at its own ending. Lines that merge into one and split again lose that: keep them apart, or follow one case in full and show the others only as a start and an ending.
- Few and large. The biggest shape is the heart of the thing. Fill the canvas from edge to edge and keep the gaps even.
- Line things up: shared left edges, shared centres, one direction to read in. Words that matter are 22 or larger, and a word belongs to the shape it touches.

## Find it

Say in one sentence what happens in this thing, with real objects in it: "The app talks to a fake mailer, because the real one would write to customers." Draw that sentence. Ask what someone standing next to it would see:

- What is there before you start, what moves, and where does it end up?
- What gets swapped, stopped, cut, copied, kept, or sent back?
- What would a friend sketch on a napkin to explain exactly this, and nothing else?

Icons joined by arrows are a template too. Use them only when something really travels from place to place. A thing that gets heavier or smaller wants two sizes side by side. A choice wants a fork. Something that repeats wants a circle, something nested wants a cutaway, something that takes time wants a line of moments, an argument wants a scale or a chain with one weak link, and a file wants its own page with the parts marked on it.

Draw things, not boxes with words in them: an envelope, a page with a yellow line, a gate, a shelf, a window with code. If you could change the words and use the picture for another project, start again. The whole story should be readable with every part still black: what goes in, what comes out, and where the unknown bits sit.

## Rules

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 860">
  <path class="s-line" d="M240 300H400M388 290l12 10l-12 10"/>
  <text class="s-text" x="140" y="360" font-size="22" text-anchor="middle">sign-up</text>
  <g data-id="b" data-at="500 390">
    <rect x="410" y="250" width="180" height="100" rx="10" fill="#fff" stroke="#0B0E12" stroke-width="3"/>
    <path d="M414 256l86 54l86 -54" fill="none" stroke="#2B5BF0" stroke-width="4"/>
  </g>
</svg>
```

- `viewBox` is `0 0 960` by 480 to 1000. Fill it: the page gives it the whole left side.
- **Each layer is one `<g data-id="its id" data-at="x y">`.** The script turns it into a black shape until its box opens, then shows your drawing. So give it a solid body with an outline people recognise, about 80 to 260 wide. Everything written or drawn inside it stays hidden until then, so put the answer there.
- **`data-at` is the middle of the label**, usually 28 under the shape. The script writes the label: two lines of up to 17 letters while black, then the name with up to two small lines. Keep 70 free below and 100 to each side.
- **Outside the parts is the scenery**: what they already know, and the arrows. It is always visible. Colour it only with these classes, so it works on light and dark: `s-line` (strong line), `s-soft` (quiet line), `s-paper` (a filled thing), `s-text`, `s-note` (quiet words).
- Inside a part use your own colours: white, near-black `#0B0E12`, blue `#2B5BF0` and at most one more that means something, such as red for an error. No gradients, no shadows, no emoji.
- `data-part="0"`, `"1"` and so on, on groups inside a part, show its `parts` when someone looks inside.
- Only `g path rect circle ellipse line polyline polygon text tspan`, with plain attributes. No `style`, `id`, `href` or `url()`.
- Text at least 16. An arrow runs through free space and ends just before what it points at. Lines never cross a word or a shape.
- Real words from the thing itself ("sned", "p.2"), not invented ones. Never write a layer's expert name in the scenery.

## One big thing beats six small ones

Often the best picture is a single large object with pieces of it blacked out. A file format is one file with its regions marked, a queue is one line of people. Before you place six shapes, ask whether they are six places on one thing.

## Read it cold

Look at the black version and forget what you know. Write down what a stranger would say happens here. If you can hand the picture alone to another agent, let it say so instead. Compare that with your sentence:

- They would say "some boxes and arrows": the outlines are wrong. Draw what each thing looks like.
- They name the start and the end but not what is odd about this thing: the odd part is missing. Draw it into the scenery, so that only the reason stays black.
- They tell your story with holes in it: done.

The first thing they say must be what it is good for. Do this at least once, and draw again if it fails.

## Look at it

Open `board.png`. For every part: is its label free, does the arrow reach it, would its black shape still make you curious? Then open a copy with every layer `knew` to see the finished picture, and delete the copy.
