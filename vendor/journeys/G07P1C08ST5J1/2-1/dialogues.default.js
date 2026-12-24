// Mirror of dialogues/g07p1c08st5j1_3-2_camp_site.json (canonical). The host's sim:config.dialogues overrides it.
window.AppletDialogues = {
 "en": {
  "active": {
   "questions": {}
  },
  "guide": {
   "steps": {
    "o1": "Here is another place where we can use what we learned.",
    "o2": "A bus starts, carrying students to a camp site.",
    "o3": "It is on the road, and we need to find the total distance to the camp site.",
    "o4": "Here is our only clue. One-third of the total distance is 120 kilometres.",
    "t1": "Step 1, understand the fraction. Tap the clue to see one-third of the total distance.",
    "r1": "One-third means the whole road",
    "r1b": "has three equal parts.",
    "r2": "The bus has covered one part.",
    "r3": "That part is 120 kilometres.",
    "s2": "Step 2, set up the division. 'Of' means multiplication, so we write it as times.",
    "s2b": "Here, the total distance is the missing number.",
    "gd": "So how do we find the total distance?",
    "rd": "We divide 120 by the number we know, one-third.",
    "s3": "Step 3, apply the reciprocal. We divide by one-third,",
    "s3b": "so we multiply by its reciprocal, 3 over 1.",
    "s3c": "3 over 1 is just 3.",
    "gt": "So how far is the camp site?",
    "rt": "120 times 3 is 360.",
    "rt2": "So the total distance is 360 kilometres.",
    "end": "The bus drives on, and reaches the camp site: 360 kilometres in all."
   },
   "wrong": {
    "t1": {
     "tiers": [
      "Tap the clue to see one-third of the total distance.",
      "Tap the clue to see one-third of the total distance."
     ]
    },
    "gd": {
     "tiers": [
      "Not yet. That makes the whole road only 40 kilometres, shorter than one part.",
      "Not quite. That gives less than 1 kilometre, but one part alone is 120."
     ],
     "byOption": {
      "d1": "Not yet. That makes the whole road only 40 kilometres, shorter than one part.",
      "d3": "Not quite. That gives less than 1 kilometre, but one part alone is 120."
     },
     "rung2": "Times one-third gave us 120. Dividing by one-third undoes it."
    },
    "gt": {
     "tiers": [
      "Not quite. That adds 3. We need 120 times 3.",
      "Not yet. That is only two parts. The whole road has three."
     ],
     "byOption": {
      "k123": "Not quite. That adds 3. We need 120 times 3.",
      "k240": "Not yet. That is only two parts. The whole road has three."
     },
     "rung2": "Each of the three parts is 120 kilometres. Count all three."
    }
   },
   "guided": {
    "t1": "Tap the clue to see one-third of the total distance.",
    "gd": "Dividing undoes times one-third. Tap 120 divided by one-third.",
    "gt": "120 times 3 is 360. Tap 360 kilometres."
   },
   "handoff": {
    "t1": "Let me do this one. I tap the clue to see one-third of the total distance.",
    "gd": "Let me do this one. I tap 120 divided by one-third.",
    "gt": "Let me do this one. I tap 360 kilometres."
   },
   "inactivity": {
    "t1": {
     "sequence": [
      "Tap the clue to see one-third of the total distance.",
      "Tap the clue to see one-third of the total distance."
     ]
    },
    "gd": {
     "sequence": [
      "Look at our math sentence. The total is multiplied by one-third.",
      "Divide to undo times. Tap the division that starts with 120.",
      "Dividing undoes times one-third. Tap 120 divided by one-third."
     ]
    },
    "gt": {
     "sequence": [
      "Each part of the road is 120 kilometres.",
      "Find 120 times 3. Tap the answer.",
      "120 times 3 is 360. Tap 360 kilometres."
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
