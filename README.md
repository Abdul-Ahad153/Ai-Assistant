# NEXUS

A voice and text assistant that understands English and Hinglish, shows you how it decides, and learns commands you teach it.

**Try it:** https://stellular-maamoul-540554.netlify.app/

My first version matched about ten fixed phrases such as "open google". This one uses a small machine learning model that I trained to work out what a sentence is asking for, so you can say it your own way.

## What makes it different

- **You can see it think.** Every request draws a cord on a switchboard, from you to the skill that answers. Each reply says how sure NEXUS was.
- **It asks when it is unsure.** If no skill is a clear match, it hangs thin cords to its three best guesses and lets you choose.
- **You can correct it.** Press "Wrong skill?", pick the right socket, and it remembers for similar sentences.
- **You can teach it.** "When I say study mode, play lofi and set a timer for 25 minutes" creates a command called "study mode".
- **It speaks Hinglish.** "Kal Hyderabad mein baarish hogi?" works as well as "Will it rain in Hyderabad tomorrow?". Replies are in English.

## What you can ask

| Skill | Example |
| --- | --- |
| Open | open github |
| Play | arijit singh ke gaane chalao |
| Search | search for data analyst jobs |
| Facts | who is apj abdul kalam |
| Words | candid ka matlab |
| Weather | kal delhi mein baarish hogi |
| Clock | days until 25 december |
| Timer | remind me to drink water in 20 minutes |
| List | add buy milk to my list |
| Maths | 18 percent of 2400 |
| Convert | 100 dollars in rupees |
| Jokes | ek joke sunao |
| Chance | flip a coin |
| Teach | when I say good night, open spotify |
| Chat | my name is Abdul |

You can ask for two things at once: "open github and add finish readme to my list".

## How it works

```
your words ─> features ─> classifier ─> skill ─> reply
                              ▲
                     your corrections
```

1. **Features.** The sentence becomes words, word pairs and groups of three letters. Letter groups help with Hinglish, where one word has many spellings (kholo, khol, kholna).
2. **Classifier.** A softmax regression gives each of the 15 skills a probability. It is trained in Python with NumPy and exported as a 120 KB file that runs in the browser.
3. **Corrections.** Sentences you have corrected are compared with new ones. A close match overrides the model.
4. **Skills.** Plain code then reads the details, such as the city, the amount or the time, and does the job. The calculator has its own parser and never runs your text as code.

NEXUS is not a large language model. It handles 15 kinds of request well and does not hold open conversations.

### Does it understand?

I trained it on 2,416 phrases, then tested it on 120 phrases I wrote separately.

| | Result |
| --- | --- |
| Right skill as first choice | 106 of 120 (88%) |
| Acted on its own | 90 |
| Acted on its own, wrongly | 3 |
| Asked instead of acting | 30 |

I wrote both sets myself, and I set the "ask" level after seeing these results. Expect somewhat lower numbers with other people's phrasing.

## Privacy

There is no account or server of mine. Your name, list, timers and commands stay in your browser. Some requests do go out to other services:

- Speech recognition is done by your browser. Chrome sends the audio to Google.
- Weather, facts, word meanings and currency requests go to [Open-Meteo](https://open-meteo.com/), [Wikipedia](https://www.wikipedia.org/), [dictionaryapi.dev](https://dictionaryapi.dev/) and [Frankfurter](https://frankfurter.dev/).

## Good to know

- Speaking works in Chrome and Edge. Typing works in every modern browser.
- Timers ring only while the page is open.
- A browser may block new tabs opened by voice. The reply always includes the link.

## Run it locally

```bash
python -m http.server 8000
# open http://localhost:8000
```

Run the tests (Node 18 or newer), or retrain the model after editing `ml/examples.py`:

```bash
npm test
pip install -r ml/requirements.txt && python ml/train.py
```

## Files

```
index.html, style.css, app.js   The page, voice and switchboard
js/brain.js       Runs the classifier and remembers corrections
js/assistant.js   Splits requests, follow-ups and taught commands
js/skills.js      What each skill does
js/maths.js       Calculator and conversions
js/when.js        Reads times and dates
data/model.json   The trained model, created by ml/train.py
ml/               Training phrases, training code and test results
tests/            Checks for understanding and skills
```
