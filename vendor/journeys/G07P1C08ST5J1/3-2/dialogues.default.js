// Mirror of dialogues/g07p1c08st5j1_taras_tank.json (canonical). The host's sim:config.dialogues overrides it.
window.AppletDialogues = {
 "en": {
  "active": {
   "questions": {}
  },
  "guide": {
   "steps": {
    "o1": "This time, the whole is a time: how long a tap takes to fill a tank.",
    "o2": "The tap runs for one hour,",
    "o2b": "and it fills seven-tenths of the tank with water.",
    "o3": "We need to find the total time to fill the tank.",
    "o4": "Here is our only clue. In one hour, the tap fills seven-tenths of the tank.",
    "t1": "Step 1, understand the fraction. Tap the clue to see seven-tenths.",
    "parts": "Into how many equal parts should we divide the tank to show seven-tenths?",
    "partsR": "The tank has ten equal parts, and the water fills seven of them.",
    "partsS": "The tap pours at the same speed all the time.",
    "partsT": "So we divide the time into ten equal parts too.",
    "hour": "Seven parts fill in one hour.",
    "tot": "All ten parts take the total time, so it is more than one hour.",
    "hourf": "One hour fills seven of the ten parts. What fraction of the total time is one hour?",
    "hourfR": "One hour is seven-tenths of the total time.",
    "s2": "Step 2, set up the division. 'Of' means times,",
    "s2b": "so seven-tenths times the total time is one hour.",
    "calc": "So how do we find the total time?",
    "calcR": "We divide one hour by the number we know, seven-tenths.",
    "s3": "Step 3, apply the reciprocal. We divide by seven-tenths,",
    "s3b": "so we multiply by its reciprocal, ten-sevenths.",
    "flipR": "One times ten-sevenths is ten-sevenths of an hour.",
    "mixed": "Ten-sevenths of an hour is one and three-sevenths hours.",
    "last": "So the tap should run for one and three-sevenths hours to fill the tank."
   },
   "wrong": {
    "t1": {
     "tiers": [
      "Tap the clue to see seven-tenths.",
      "Tap the clue to see seven-tenths."
     ]
    },
    "parts": {
     "tiers": [
      "Not yet. Seven is only the parts the water fills, not all the parts of the tank.",
      "Not quite. Three is only the parts left empty, not all the parts of the tank."
     ],
     "byOption": {
      "p7": "Not yet. Seven is only the parts the water fills, not all the parts of the tank.",
      "p3": "Not quite. Three is only the parts left empty, not all the parts of the tank."
     },
     "rung2": "The denominator of seven-tenths tells how many equal parts make the whole tank."
    },
    "hourf": {
     "tiers": [
      "Not quite. Those three parts are the time after the one hour, not the hour itself.",
      "Not yet. That is only one part, but one hour fills seven parts."
     ],
     "byOption": {
      "f310": "Not quite. Those three parts are the time after the one hour, not the hour itself.",
      "f110": "Not yet. That is only one part, but one hour fills seven parts."
     },
     "rung2": "Count the parts that one hour fills, out of all ten equal parts."
    },
    "calc": {
     "tiers": [
      "Not yet. That is only seven-tenths of one hour, but the whole tank takes more than one hour.",
      "Not quite. That is still seven-tenths, less than the hour seven parts took."
     ],
     "byOption": {
      "m": "Not yet. That is only seven-tenths of one hour, but the whole tank takes more than one hour.",
      "r": "Not quite. That is still seven-tenths, less than the hour seven parts took."
     },
     "rung2": "One hour is the amount we know, and seven-tenths is its fraction."
    }
   },
   "guided": {
    "t1": "Tap the clue to see seven-tenths.",
    "parts": "Seven-tenths means ten equal parts. Tap 10.",
    "hourf": "One hour fills seven of the ten equal parts. Tap seven-tenths.",
    "calc": "We divide the hour by its fraction. Tap one divided by seven-tenths."
   },
   "handoff": {
    "t1": "Let me do this one. I tap the clue to see seven-tenths.",
    "parts": "Let me do this one. I tap 10.",
    "hourf": "Let me do this one. I tap seven-tenths.",
    "calc": "Let me do this one. I tap one divided by seven-tenths."
   },
   "inactivity": {
    "t1": {
     "sequence": [
      "Tap the clue to see seven-tenths.",
      "Tap the clue to see seven-tenths."
     ]
    },
    "parts": {
     "sequence": [
      "Look at the denominator of seven-tenths.",
      "The denominator tells how many equal parts make the whole tank. Tap that number.",
      "Seven-tenths means ten equal parts. Tap 10."
     ]
    },
    "hourf": {
     "sequence": [
      "Look at the time bar.",
      "Count the parts that one hour fills, out of all ten. Tap that fraction.",
      "One hour fills seven of the ten equal parts. Tap seven-tenths."
     ]
    },
    "calc": {
     "sequence": [
      "Look at our math sentence. The total time is multiplied by seven-tenths.",
      "Divide to undo times. Tap the division that starts with 1.",
      "We divide the hour by its fraction. Tap one divided by seven-tenths."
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
