// Mirror of dialogues/g07p1c08st5j1_aditis_book.json (canonical). The host's sim:config.dialogues overrides it.
window.AppletDialogues = {
 "en": {
  "active": {
   "questions": {}
  },
  "guide": {
   "steps": {
    "o1": "Aditi is reading a book. Let’s see how far she gets.",
    "q1": "She reads one-fifth of her book first.",
    "q2": "Forty more pages take her to seven-tenths of the book.",
    "q3": "We need to find how many pages are left.",
    "b1": "Step 1, understand the fraction. One-fifth of the book is one of five equal parts.",
    "b2": "Seven-tenths of the book is seven of ten equal parts.",
    "b3": "The forty pages come after the first one-fifth, and end at seven-tenths.",
    "g1": "So how do we find the fraction for the forty pages?",
    "r1": "We take one-fifth away from seven-tenths.",
    "a2": "To subtract, the fractions need the same denominator.",
    "a3": "One-fifth is the same as two-tenths.",
    "g3": "What is seven-tenths minus two-tenths?",
    "a5": "That leaves five-tenths, the forty pages.",
    "a5b": "Five-tenths is the same as one half.",
    "s2": "Step 2, set up the division. One half of the total pages is forty.",
    "s2b": "'Of' means multiplication, so we write it as times.",
    "gd": "So how do we find the total pages?",
    "rd": "We divide 40 by the number we know, one half.",
    "s3": "Step 3, apply the reciprocal. We divide by one half,",
    "s3b": "so we multiply by its reciprocal, 2 over 1.",
    "r8": "40 times 2 is 80. The book has 80 pages.",
    "b5": "Now we use the whole to find the pages left.",
    "gL": "She has read seven-tenths of the book. What fraction of the book is left?",
    "a11": "Three-tenths of the 80 pages are left.",
    "a12": "'Of' means multiplication.",
    "a13": "One-tenth of 80 pages is 8 pages.",
    "a13b": "Three-tenths are 8 times 3.",
    "g9": "So how many pages are left?",
    "a14": "8 times 3 is 24.",
    "end": "So 24 pages are left to be read."
   },
   "wrong": {
    "g1": {
     "tiers": [
      "Not yet. That would be nine-tenths of the book, more than she has read.",
      "Not quite. The first one-fifth is smaller than the seven-tenths she has read."
     ],
     "byOption": {
      "b": "Not yet. That would be nine-tenths of the book, more than she has read.",
      "c": "Not quite. The first one-fifth is smaller than the seven-tenths she has read."
     },
     "rung2": "Look at the book. Take away what she read first."
    },
    "g3": {
     "tiers": [
      "Not yet. Count again: 7 tenths take away 2 tenths.",
      "Not quite. That adds the two fractions. We need to take away."
     ],
     "byOption": {
      "b": "Not yet. Count again: 7 tenths take away 2 tenths.",
      "c": "Not quite. That adds the two fractions. We need to take away."
     },
     "rung2": "Take 2 tenths away from 7 tenths."
    },
    "gd": {
     "tiers": [
      "Not yet. That gives only 20 pages, fewer than the 40 pages we know.",
      "Not quite. That gives less than one page, but the book has more than 40 pages."
     ],
     "byOption": {
      "b": "Not yet. That gives only 20 pages, fewer than the 40 pages we know.",
      "c": "Not quite. That gives less than one page, but the book has more than 40 pages."
     },
     "rung2": "Look at our math sentence. Which way undoes times one half?"
    },
    "gL": {
     "tiers": [
      "Not quite. Seven-tenths is the part she has read, not the part left.",
      "Not yet. One half is the forty pages, not the part left."
     ],
     "byOption": {
      "b": "Not quite. Seven-tenths is the part she has read, not the part left.",
      "c": "Not yet. One half is the forty pages, not the part left."
     },
     "rung2": "Look at the bar of tenths. How many parts has she not read?"
    },
    "g9": {
     "tiers": [
      "Not quite. That is the pages she has read, not the pages left.",
      "Not yet. That adds 8 and 3. We need 8 times 3."
     ],
     "byOption": {
      "b": "Not quite. That is the pages she has read, not the pages left.",
      "c": "Not yet. That adds 8 and 3. We need 8 times 3."
     },
     "rung2": "Each of the three tenths left is 8 pages. Count all three."
    }
   },
   "guided": {
    "g1": "The forty pages come after the first one-fifth. Tap seven-tenths minus one-fifth.",
    "g3": "Seven tenths take away two tenths leaves five tenths. Tap five-tenths.",
    "gd": "Dividing undoes times. Tap forty divided by one half.",
    "gL": "Three of the ten equal parts are not read yet. Tap three-tenths.",
    "g9": "8 times 3 is 24. Tap 24."
   },
   "handoff": {
    "g1": "Let me do this one. I tap seven-tenths minus one-fifth.",
    "g3": "Let me do this one. I tap five-tenths.",
    "gd": "Let me do this one. I tap forty divided by one half.",
    "gL": "Let me do this one. I tap three-tenths.",
    "g9": "Let me do this one. I tap 24."
   },
   "inactivity": {
    "g1": {
     "sequence": [
      "The forty pages sit between one-fifth and seven-tenths.",
      "Start with seven-tenths, and take away one-fifth. Tap it.",
      "The forty pages come after the first one-fifth. Tap seven-tenths minus one-fifth."
     ]
    },
    "g3": {
     "sequence": [
      "Look at the bar of tenths.",
      "Take 2 tenths away from 7 tenths. Tap the fraction left.",
      "Seven tenths take away two tenths leaves five tenths. Tap five-tenths."
     ]
    },
    "gd": {
     "sequence": [
      "Our math sentence has times one half.",
      "Divide to undo times. Tap the division that starts with 40.",
      "Dividing undoes times. Tap forty divided by one half."
     ]
    },
    "gL": {
     "sequence": [
      "Look at the bar of tenths. Which parts has she not read?",
      "How many of the ten equal parts are left? Tap that fraction.",
      "Three of the ten equal parts are not read yet. Tap three-tenths."
     ]
    },
    "g9": {
     "sequence": [
      "Each tenth of the book is 8 pages.",
      "Three tenths are left. Find 8 times 3. Tap it.",
      "8 times 3 is 24. Tap 24."
     ]
    }
   }
  },
  "done": {
   "events": {
    "activityComplete": ""
   }
  }
 }
};
