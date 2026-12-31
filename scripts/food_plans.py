"""Writes data/food_plans.json: a day of Indian-friendly meals and snacks for each age group.
General guidance only, drawn from ICMR-NIN Dietary Guidelines for Indians (2024), WHO healthy diet and sugars
guidance, IAP guidance on infant and young child feeding, and AAP choking prevention. No medical claims.
Diet flags: v = vegetarian, e = has egg, n = has meat or fish.
Run: python3 scripts/food_plans.py"""
import json, os

def o(name, diet='v'): return {'name': name, 'diet': diet}

PLANS = [
 {'id': 'toddler', 'stages': ['S1'], 'title': 'Ages 1–2', 'texture': 'Soft, mashed or finely chopped family food. Let them feed themselves.',
  'meals': [
   {'id': 'breakfast', 'name': 'Breakfast', 'time': '8 am', 'options': [o('Ragi porridge with mashed banana'), o('Soft idli with dal'), o('Vegetable suji upma, soft'), o('Mashed boiled egg with soft roti pieces', 'e'), o('Vegetable dalia, soft')]},
   {'id': 'snack1', 'name': 'Morning snack', 'time': '10:30 am', 'options': [o('Soft fruit pieces: banana, papaya or chikoo'), o('Plain curd'), o('Steamed sweet potato')]},
   {'id': 'lunch', 'name': 'Lunch', 'time': '12:30 pm', 'options': [o('Soft vegetable khichdi with a little ghee'), o('Rice, mashed dal and soft vegetables'), o('Soft roti dipped in dal, with paneer bits'), o('Rice with soft boneless fish', 'n'), o('Rice with soft minced chicken', 'n')]},
   {'id': 'snack2', 'name': 'Evening snack', 'time': '4 pm', 'options': [o('Milk or curd with fruit'), o('Soft vegetable cheela'), o('Mashed potato and peas')]},
   {'id': 'dinner', 'name': 'Dinner', 'time': '7 pm', 'options': [o('Moong dal khichdi'), o('Soft roti with dal and vegetable'), o('Soft vegetable pulao'), o('Egg curry with soft rice', 'e')]},
  ],
  'tips': ['Offer water through the day.', 'Milk or curd twice a day is a good habit.', 'No added sugar or salt in food or drinks under age 2.', 'Choking risks: cut grapes lengthwise; no whole nuts, popcorn or hard pieces.', 'No tea, coffee, juice packs or fizzy drinks.'],
 },
 {'id': 'preschool', 'stages': ['S2'], 'title': 'Ages 3–5', 'texture': 'Family food in small pieces. Let them serve and choose a little.',
  'meals': [
   {'id': 'breakfast', 'name': 'Breakfast', 'time': '8 am', 'options': [o('Vegetable poha with crushed peanuts'), o('Idli or dosa with sambar'), o('Besan cheela with chutney'), o('Egg bhurji with roti', 'e'), o('Ragi or oats porridge with fruit')]},
   {'id': 'snack1', 'name': 'Morning snack', 'time': '10:30 am', 'options': [o('Seasonal fruit'), o('Soft sprouts chaat'), o('Buttermilk with roasted makhana')]},
   {'id': 'lunch', 'name': 'Lunch', 'time': '12:30 pm', 'options': [o('Rice, dal, vegetable sabzi and curd'), o('Roti, rajma or chole, and cucumber'), o('Vegetable pulao with raita'), o('Fish curry with rice', 'n'), o('Chicken curry with roti', 'n')]},
   {'id': 'snack2', 'name': 'Evening snack', 'time': '4 pm', 'options': [o('Milk with a banana'), o('Sweet corn chaat'), o('Vegetable sandwich'), o('Date and ground-nut laddoo, homemade')]},
   {'id': 'dinner', 'name': 'Dinner', 'time': '7 pm', 'options': [o('Vegetable khichdi'), o('Roti, paneer sabzi and dal'), o('Vegetable uttapam with sambar'), o('Egg curry with rice', 'e')]},
  ],
  'tips': ['Fill half the plate with vegetables and fruit.', 'Water is the best drink.', 'Keep sweets and packaged snacks occasional.', 'Whole nuts and whole grapes are still choking risks under 5.', 'Eat together when you can.'],
 },
 {'id': 'school', 'stages': ['S3', 'S4'], 'title': 'Ages 6–12', 'texture': 'Full family meals, plus a packed tiffin on school days.',
  'meals': [
   {'id': 'breakfast', 'name': 'Breakfast', 'time': '7:30 am', 'options': [o('Vegetable or paneer paratha with curd'), o('Idli or dosa with sambar'), o('Vegetable poha or upma with peanuts'), o('Vegetable omelette with toast', 'e'), o('Ragi or oats porridge with nuts and fruit')]},
   {'id': 'snack1', 'name': 'School tiffin', 'time': '10:30 am', 'options': [o('Fruit and roasted chana'), o('Vegetable sandwich'), o('Mini idlis'), o('Paneer and vegetable roll'), o('Boiled egg and fruit', 'e')]},
   {'id': 'lunch', 'name': 'Lunch', 'time': '1 pm', 'options': [o('Roti, dal, sabzi, salad and curd'), o('Rice, sambar, vegetable poriyal and curd'), o('Rajma or chole with rice and salad'), o('Fish or chicken with rice and vegetables', 'n')]},
   {'id': 'snack2', 'name': 'After school', 'time': '4:30 pm', 'options': [o('Milk or lassi with fruit'), o('Corn or chana chaat'), o('Roasted makhana and peanuts'), o('Homemade dhokla')]},
   {'id': 'dinner', 'name': 'Dinner', 'time': '7:30 pm', 'options': [o('Roti with dal and sabzi'), o('Vegetable khichdi with raita'), o('Vegetable pulao with raita'), o('Egg curry with roti', 'e'), o('Chicken curry with roti', 'n')]},
  ],
  'tips': ['Eat breakfast before school.', 'Send a water bottle every day.', 'Keep chips, sweets and sugary drinks occasional.', 'Active days need a bigger snack.', 'Let them help pack their tiffin.'],
 },
 {'id': 'teen', 'stages': ['S5', 'S6'], 'title': 'Ages 13–18', 'texture': 'Growing bodies need more food. Teens can plan and cook some meals.',
  'meals': [
   {'id': 'breakfast', 'name': 'Breakfast', 'time': '7:30 am', 'options': [o('Stuffed paratha with curd'), o('Moong dal cheela with chutney'), o('Eggs with whole-wheat toast', 'e'), o('Oats or dalia with milk, nuts and fruit'), o('Idli or dosa with sambar')]},
   {'id': 'snack1', 'name': 'Mid-morning', 'time': '11 am', 'options': [o('Fruit and a handful of nuts'), o('Sprouts chaat'), o('Paneer sandwich'), o('Boiled eggs', 'e')]},
   {'id': 'lunch', 'name': 'Lunch', 'time': '1:30 pm', 'options': [o('Roti, dal, sabzi, salad and curd'), o('Rice with rajma or chole and salad'), o('Rice, sambar, vegetables and curd'), o('Fish or chicken curry with rice', 'n')]},
   {'id': 'snack2', 'name': 'Evening snack', 'time': '5 pm', 'options': [o('Lassi or buttermilk'), o('Roasted chana and makhana'), o('Fruit chaat'), o('Peanut butter sandwich')]},
   {'id': 'dinner', 'name': 'Dinner', 'time': '8 pm', 'options': [o('Roti with paneer or soya sabzi and dal'), o('Vegetable pulao with raita'), o('Khichdi with vegetables'), o('Egg or chicken with roti and vegetables', 'n')]},
  ],
  'tips': ['Dairy, green leafy vegetables and pulses help growing bones and blood.', "Don't skip breakfast, even on exam days.", 'Skip energy drinks and keep caffeine low.', 'Talk about strength and energy, not weight.', 'If meals are often skipped or there is worry about weight, talk to a doctor.'],
 },
]

OUT = {
 'plate': [{'part': 'Vegetables and fruit', 'share': 50}, {'part': 'Whole grains', 'share': 25}, {'part': 'Dal, beans, paneer, egg, fish or meat', 'share': 25}],
 'plate_note': 'Plus milk or curd, and water.',
 'care_note': 'For allergies, medical conditions or special diets, follow your doctor or dietitian.',
 'sources': ['REF-ICMR-NIN-DGI-2024', 'REF-WHO-SUGAR-2015', 'REF-AAP-CHOKING', 'REF-CDC-CHOKING'],
 'plans': PLANS,
}
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'food_plans.json')
json.dump(OUT, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(sum(len(m['options']) for pl in PLANS for m in pl['meals']))
