# Design system

Godown is used all day by people who are busy with something else: a phone call, a delivery, a queue.
So the design has one job, which is to answer three questions quickly: **where am I, what state is this in,
and whose move is it?**

## Where the look comes from

An Indian warehouse: carton labels, batch stamps, dockets, yellow floor tape. Not from other software.

| Decision                     | Why                                                                                                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Neutral greys, black buttons | Tables are the product. Colour behind numbers makes them harder to read.                                      |
| One yellow (`mark`)          | It always means "you are here": current page, current stage, today. Used for anything else, it stops working. |
| Green, amber, red, blue      | Reserved for status, and always next to a word. About 1 in 12 men cannot rely on red against green.           |
| One typeface, Archivo        | It has a width axis: wide for titles, narrow for codes such as `SNK-CHIP-50`, so long codes fit in tables.    |
| Tabular numbers              | Every digit has the same width, so columns of money line up and a wrong magnitude stands out.                 |

## Tokens

Defined in `src/app/globals.css`. Components use the **role** (`text-muted`, `bg-surface`), never a hex value.
Changing the brand is then a change in one file.

- Surfaces: `canvas` (page), `surface` (cards), `sunken` (wells), `line`, `line-strong`
- Text: `ink`, `muted`, `faint`
- Action: `action`, `action-hover`
- Position: `mark`, `mark-soft`
- Status: `ok`, `warn`, `bad`, `info`, each with a `-soft` background

## How the app explains itself

| Need                                  | Component                      | Text lives in         |
| ------------------------------------- | ------------------------------ | --------------------- |
| "What does this word mean?"           | `<Term id="fefo" />`           | `src/lib/glossary.ts` |
| "What is this screen for?"            | `<PageHeader guide="stock" />` | `src/lib/guides.ts`   |
| "What happens next, and who does it?" | `<StageTrack />`               | `src/lib/flows.ts`    |
| "How does it all fit together?"       | `/help`                        | all of the above      |

The text is data, not JSX. One edit updates the tooltip, the help page and the stage tracker together, and
`flows.test.ts` fails if a document status has no explanation.

## Rules

- Sentence case. No all-caps labels, no small label above a title.
- Say what a button does: "Confirm & reserve stock", not "Submit".
- An empty table says what to do next.
- An error says what went wrong and what to do about it.
- Destructive actions ask for a reason, and the reason is kept in the history.
- Dates look like `12 Apr 2027`. `04/12/27` means two different days to two different people.
- Every tooltip also works by keyboard and by touch. Hover alone excludes both.
- Pages work at 375px wide without sideways scrolling (tested in `e2e/guidance.spec.ts`). Wide tables scroll inside their card.

## Alternatives considered

- **shadcn/ui or a component library** such as Astryx or MUI: faster to start and well tested. We own about
  twelve small components instead, because an ERP needs dense tables and few widgets, and a library's look is
  recognisable. With a bigger team, or a need for comboboxes and date-range pickers, a library is the better choice.
- **Dark sidebar and gradient cards**: the common dashboard look. It says nothing about this product.
