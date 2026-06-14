'use strict';

// Data-only curriculum and scene configuration.
// Important: these internal ids and phrases are never rendered as visible words in the game.
window.BABBLE_BAZAAR_CONTENT = Object.freeze({
  version: 2,
  world: Object.freeze({ width: 960, height: 640, tile: 32 }),
  scene: Object.freeze({
    handoff: Object.freeze({ x: 600, y: 192, w: 236, h: 96 }),
    counterFront: Object.freeze({ x: 590, y: 180, w: 260, h: 126 }),
    customerStart: Object.freeze({ x: 718, y: 116 }),
    playerStart: Object.freeze({ x: 480, y: 490, r: 15, speed: 240, face: 1 }),
    obstacles: Object.freeze([
      Object.freeze({ x: 0, y: 0, w: 960, h: 28 }),
      Object.freeze({ x: 0, y: 612, w: 960, h: 28 }),
      Object.freeze({ x: 0, y: 0, w: 28, h: 640 }),
      Object.freeze({ x: 932, y: 0, w: 28, h: 640 }),
      Object.freeze({ x: 120, y: 120, w: 330, h: 38 }),
      Object.freeze({ x: 120, y: 315, w: 255, h: 38 }),
      Object.freeze({ x: 585, y: 92, w: 285, h: 58 }),
      Object.freeze({ x: 575, y: 150, w: 24, h: 152 }),
      Object.freeze({ x: 832, y: 150, w: 24, h: 152 })
    ])
  }),
  economy: Object.freeze({ rewardCoins: 7 }),
  audio: Object.freeze({
    manifest: 'assets/audio/manifest.json',
    positiveAudioKey: 'thank_you',
    partialAudioKey: 'yes',
    levelUpAudioKey: 'well_done',
    greetingAudioKeys: Object.freeze(['hello', 'hi_there', 'good_morning', 'good_afternoon']),
    handoffAudioKey: 'here_you_are',
    welcomeAudioKey: 'youre_welcome',
    farewellAudioKeys: Object.freeze(['see_you_later', 'have_a_nice_day'])
  }),
  items: Object.freeze([
    Object.freeze({ id: 'apple', role: 'request', shape: 'apple', home: Object.freeze({ x: 154, y: 190 }), audioKey: 'apple', correctionAudioKey: 'that_is_an_apple' }),
    Object.freeze({ id: 'banana', role: 'request', shape: 'banana', home: Object.freeze({ x: 252, y: 190 }), audioKey: 'banana', correctionAudioKey: 'that_is_a_banana' }),
    Object.freeze({ id: 'carrot', role: 'request', shape: 'carrot', home: Object.freeze({ x: 352, y: 190 }), audioKey: 'carrot', correctionAudioKey: 'that_is_a_carrot' }),
    Object.freeze({ id: 'tomato', role: 'request', shape: 'tomato', home: Object.freeze({ x: 433, y: 190 }), audioKey: 'tomato', correctionAudioKey: 'that_is_a_tomato' }),
    Object.freeze({ id: 'bread', role: 'request', shape: 'bread', home: Object.freeze({ x: 150, y: 386 }), audioKey: 'bread', correctionAudioKey: 'that_is_bread' }),
    Object.freeze({ id: 'cheese', role: 'request', shape: 'cheese', home: Object.freeze({ x: 244, y: 386 }), audioKey: 'cheese', correctionAudioKey: 'that_is_cheese' }),
    Object.freeze({ id: 'cup', role: 'request', shape: 'cup', home: Object.freeze({ x: 338, y: 386 }), audioKey: 'cup', correctionAudioKey: 'that_is_a_cup' }),
    Object.freeze({ id: 'plate', role: 'request', shape: 'plate', home: Object.freeze({ x: 426, y: 386 }), audioKey: 'plate', correctionAudioKey: 'that_is_a_plate' }),
    Object.freeze({ id: 'bowl', role: 'request', shape: 'bowl', home: Object.freeze({ x: 654, y: 424 }), audioKey: 'bowl', correctionAudioKey: 'that_is_a_bowl' }),
    Object.freeze({ id: 'milk', role: 'request', shape: 'milk', home: Object.freeze({ x: 740, y: 424 }), audioKey: 'milk', correctionAudioKey: 'that_is_milk' }),
    Object.freeze({ id: 'kettle', role: 'request', shape: 'kettle', home: Object.freeze({ x: 825, y: 424 }), audioKey: 'kettle', correctionAudioKey: 'that_is_a_kettle' }),
    Object.freeze({ id: 'knife', role: 'tool', shape: 'knife', home: Object.freeze({ x: 832, y: 346 }), audioKey: 'knife', correctionAudioKey: 'that_is_a_knife' }),
    Object.freeze({ id: 'rock', role: 'distractor', shape: 'rock', home: Object.freeze({ x: 734, y: 500 }), audioKey: 'rock', correctionAudioKey: 'that_is_a_rock' })
  ]),
  orders: Object.freeze([
    Object.freeze({ id: 'apple_please', cefr: 'A1', audioKey: 'order_apple_please', targetItemIds: Object.freeze(['apple']), concepts: Object.freeze(['noun', 'please']) }),
    Object.freeze({ id: 'banana_please', cefr: 'A1', audioKey: 'order_banana_please', targetItemIds: Object.freeze(['banana']), concepts: Object.freeze(['noun', 'please']) }),
    Object.freeze({ id: 'bread_please', cefr: 'A1', audioKey: 'order_bread_please', targetItemIds: Object.freeze(['bread']), concepts: Object.freeze(['noun', 'please']) }),
    Object.freeze({ id: 'give_carrot', cefr: 'A1', audioKey: 'order_give_me_a_carrot', targetItemIds: Object.freeze(['carrot']), concepts: Object.freeze(['imperative', 'noun']) }),
    Object.freeze({ id: 'cup_need', cefr: 'A1', audioKey: 'order_i_need_a_cup', targetItemIds: Object.freeze(['cup']), concepts: Object.freeze(['need', 'article']) }),

    Object.freeze({ id: 'social_hello_apple', cefr: 'A1', audioKey: 'order_hello_apple_please', targetItemIds: Object.freeze(['apple']), concepts: Object.freeze(['greeting', 'please', 'noun']) }),
    Object.freeze({ id: 'social_good_morning_bread', cefr: 'A1', audioKey: 'order_good_morning_bread_please', targetItemIds: Object.freeze(['bread']), concepts: Object.freeze(['greeting', 'please', 'noun']) }),
    Object.freeze({ id: 'social_hi_cup', cefr: 'A2', audioKey: 'order_hi_could_i_have_cup_please', targetItemIds: Object.freeze(['cup']), concepts: Object.freeze(['greeting', 'polite-request', 'please']) }),
    Object.freeze({ id: 'social_good_afternoon_milk', cefr: 'A1', audioKey: 'order_good_afternoon_milk_please', targetItemIds: Object.freeze(['milk']), concepts: Object.freeze(['greeting', 'please', 'noun']) }),
    Object.freeze({ id: 'social_hello_cheese', cefr: 'A1', audioKey: 'order_hello_cheese_please', targetItemIds: Object.freeze(['cheese']), concepts: Object.freeze(['greeting', 'please', 'noun']) }),
    Object.freeze({ id: 'social_banana_thanks', cefr: 'A1', audioKey: 'order_please_banana', targetItemIds: Object.freeze(['banana']), concepts: Object.freeze(['please', 'thank-you', 'noun']) }),

    Object.freeze({ id: 'apple_and_banana', cefr: 'A1', audioKey: 'order_apple_and_banana', targetItemIds: Object.freeze(['apple', 'banana']), concepts: Object.freeze(['and', 'two-items']) }),
    Object.freeze({ id: 'bread_and_cheese', cefr: 'A1', audioKey: 'order_bread_and_cheese', targetItemIds: Object.freeze(['bread', 'cheese']), concepts: Object.freeze(['and', 'two-items']) }),
    Object.freeze({ id: 'cup_and_plate', cefr: 'A1', audioKey: 'order_cup_and_plate', targetItemIds: Object.freeze(['cup', 'plate']), concepts: Object.freeze(['and', 'two-items']) }),
    Object.freeze({ id: 'tomato_and_carrot', cefr: 'A1', audioKey: 'order_tomato_and_carrot', targetItemIds: Object.freeze(['tomato', 'carrot']), concepts: Object.freeze(['and', 'two-items']) }),

    Object.freeze({ id: 'red_apple', cefr: 'A1', audioKey: 'order_red_apple', targetItemIds: Object.freeze(['apple']), concepts: Object.freeze(['color', 'adjective-noun']) }),
    Object.freeze({ id: 'yellow_banana', cefr: 'A1', audioKey: 'order_yellow_banana', targetItemIds: Object.freeze(['banana']), concepts: Object.freeze(['color', 'adjective-noun']) }),
    Object.freeze({ id: 'white_plate', cefr: 'A1', audioKey: 'order_white_plate', targetItemIds: Object.freeze(['plate']), concepts: Object.freeze(['color', 'adjective-noun']) }),
    Object.freeze({ id: 'fresh_bread', cefr: 'A2', audioKey: 'order_fresh_bread', targetItemIds: Object.freeze(['bread']), concepts: Object.freeze(['state-adjective']) }),
    Object.freeze({ id: 'cold_milk', cefr: 'A2', audioKey: 'order_cold_milk', targetItemIds: Object.freeze(['milk']), concepts: Object.freeze(['temperature']) }),

    Object.freeze({ id: 'two_apples', cefr: 'A1', audioKey: 'order_two_apples', targetItemIds: Object.freeze(['apple', 'apple']), concepts: Object.freeze(['quantity', 'plural']) }),
    Object.freeze({ id: 'two_cups', cefr: 'A1', audioKey: 'order_two_cups', targetItemIds: Object.freeze(['cup', 'cup']), concepts: Object.freeze(['quantity', 'plural']) }),
    Object.freeze({ id: 'three_carrots', cefr: 'A1', audioKey: 'order_three_carrots', targetItemIds: Object.freeze(['carrot', 'carrot', 'carrot']), concepts: Object.freeze(['quantity', 'plural']) }),
    Object.freeze({ id: 'put_apple_in_basket', type: 'place', targetZone: 'basket', cefr: 'A2', audioKey: 'order_put_apple_in_basket', targetItemIds: Object.freeze(['apple']), concepts: Object.freeze(['preposition', 'in']) }),
    Object.freeze({ id: 'put_cup_on_table', type: 'place', targetZone: 'table', cefr: 'A2', audioKey: 'order_put_cup_on_table', targetItemIds: Object.freeze(['cup']), concepts: Object.freeze(['preposition', 'on']) }),
    Object.freeze({ id: 'wash_cup', type: 'craft', station: 'sink', requiresPrepared: 'wash', cefr: 'A2', audioKey: 'order_wash_cup', targetItemIds: Object.freeze(['cup']), concepts: Object.freeze(['verb', 'wash']) }),
    Object.freeze({ id: 'toast_bread', type: 'craft', station: 'oven', requiresPrepared: 'toast', cefr: 'A2', audioKey: 'order_toast_bread', targetItemIds: Object.freeze(['bread']), concepts: Object.freeze(['verb', 'toast']) }),
    Object.freeze({ id: 'wash_plate', type: 'craft', station: 'sink', requiresPrepared: 'wash', cefr: 'A2', audioKey: 'order_wash_plate', targetItemIds: Object.freeze(['plate']), concepts: Object.freeze(['verb', 'wash', 'dishware']) }),
    Object.freeze({ id: 'cut_cheese', type: 'craft', station: 'cutting_board', requiresPrepared: 'cut', cefr: 'A2', audioKey: 'order_cut_cheese', targetItemIds: Object.freeze(['cheese']), concepts: Object.freeze(['verb', 'cut', 'food-prep']) }),
    Object.freeze({ id: 'heat_milk', type: 'craft', station: 'pot', requiresPrepared: 'cook', cefr: 'A2', audioKey: 'order_heat_milk', targetItemIds: Object.freeze(['milk']), concepts: Object.freeze(['verb', 'heat', 'temperature']) }),
    Object.freeze({ id: 'cook_carrot', type: 'craft', station: 'pot', requiresPrepared: 'cook', cefr: 'A2', audioKey: 'order_cook_carrot', targetItemIds: Object.freeze(['carrot']), concepts: Object.freeze(['verb', 'cook', 'food-prep']) }),
    Object.freeze({ id: 'toast_bread_again', type: 'craft', station: 'oven', requiresPrepared: 'toast', cefr: 'A2', audioKey: 'order_toast_bread_again', targetItemIds: Object.freeze(['bread']), concepts: Object.freeze(['verb', 'toast', 'bring']) }),

    Object.freeze({ id: 'polite_milk', cefr: 'A2', audioKey: 'order_could_i_have_milk', targetItemIds: Object.freeze(['milk']), concepts: Object.freeze(['polite-request']) }),
    Object.freeze({ id: 'id_like_cheese', cefr: 'A2', audioKey: 'order_id_like_cheese', targetItemIds: Object.freeze(['cheese']), concepts: Object.freeze(['polite-request']) }),
    Object.freeze({ id: 'plate_next_to_bowl', type: 'place', targetZone: 'table', cefr: 'A2', audioKey: 'order_plate_next_to_bowl', targetItemIds: Object.freeze(['plate']), concepts: Object.freeze(['preposition', 'next-to']) }),
    Object.freeze({ id: 'cup_under_bowl', type: 'place', targetZone: 'table', cefr: 'B1-bridge', audioKey: 'order_cup_under_blue_bowl', targetItemIds: Object.freeze(['cup']), concepts: Object.freeze(['relative-clause', 'preposition']) }),

    Object.freeze({ id: 'hot_drink', cefr: 'A2', audioKey: 'order_something_hot_to_drink', targetItemIds: Object.freeze(['kettle']), concepts: Object.freeze(['abstract-category', 'hot-drink']) }),
    Object.freeze({ id: 'cut_bread_tool', type: 'craft', station: 'cutting_board', requiresPrepared: 'cut', cefr: 'A2', audioKey: 'order_can_you_cut_bread', targetItemIds: Object.freeze(['bread']), concepts: Object.freeze(['verb', 'tool-use']) }),
    Object.freeze({ id: 'if_no_bread_cheese', cefr: 'B1-bridge', audioKey: 'order_if_no_bread_cheese', targetItemIds: Object.freeze(['cheese']), concepts: Object.freeze(['conditional', 'instead']) }),
    Object.freeze({ id: 'not_tomato_cheese', cefr: 'B1-bridge', audioKey: 'order_not_tomato_need_cheese', targetItemIds: Object.freeze(['cheese']), concepts: Object.freeze(['negation', 'contrast']) }),
    Object.freeze({ id: 'milk_and_bread_family', cefr: 'B1-bridge', audioKey: 'order_milk_for_child_bread_for_mother', targetItemIds: Object.freeze(['milk', 'bread']), concepts: Object.freeze(['reason', 'family', 'two-recipient']) })
  ]),
  lessons: Object.freeze([
    Object.freeze({ id: 'day-01-nouns', cefr: 'A1', successesToAdvance: 4, requestItemIds: Object.freeze(['apple', 'banana', 'carrot', 'bread', 'cup']), distractorItemIds: Object.freeze(['rock']), orderIds: Object.freeze(['apple_please', 'banana_please', 'bread_please', 'give_carrot', 'cup_need']) }),
    Object.freeze({ id: 'day-02-and', cefr: 'A1', successesToAdvance: 4, requestItemIds: Object.freeze(['apple', 'banana', 'bread', 'cheese', 'cup', 'plate', 'tomato', 'carrot']), distractorItemIds: Object.freeze(['rock']), orderIds: Object.freeze(['apple_and_banana', 'bread_and_cheese', 'cup_and_plate', 'tomato_and_carrot']) }),
    Object.freeze({ id: 'day-03-descriptions', cefr: 'A1/A2', successesToAdvance: 5, requestItemIds: Object.freeze(['apple', 'banana', 'plate', 'bread', 'milk']), distractorItemIds: Object.freeze(['rock']), orderIds: Object.freeze(['red_apple', 'yellow_banana', 'white_plate', 'fresh_bread', 'cold_milk']) }),
    Object.freeze({ id: 'day-04-quantities', cefr: 'A1/A2', successesToAdvance: 5, requestItemIds: Object.freeze(['apple', 'cup', 'carrot']), distractorItemIds: Object.freeze(['rock']), orderIds: Object.freeze(['two_apples', 'two_cups', 'three_carrots', 'put_apple_in_basket', 'put_cup_on_table']) }),
    Object.freeze({ id: 'day-05-actions', cefr: 'A2', successesToAdvance: 5, requestItemIds: Object.freeze(['milk', 'cheese', 'plate', 'cup', 'bowl', 'kettle', 'knife', 'bread']), distractorItemIds: Object.freeze(['rock']), orderIds: Object.freeze(['polite_milk', 'id_like_cheese', 'plate_next_to_bowl', 'hot_drink', 'wash_cup', 'toast_bread', 'cut_bread_tool']) }),
    Object.freeze({ id: 'day-06-b1-service', cefr: 'B1-bridge', successesToAdvance: 6, requestItemIds: Object.freeze(['cup', 'cheese', 'milk', 'bread']), distractorItemIds: Object.freeze(['tomato', 'rock']), orderIds: Object.freeze(['cup_under_bowl', 'if_no_bread_cheese', 'not_tomato_cheese', 'milk_and_bread_family']) }),
    Object.freeze({ id: 'day-07-small-talk', cefr: 'A1/A2', successesToAdvance: 6, requestItemIds: Object.freeze(['apple', 'banana', 'bread', 'cheese', 'cup', 'milk']), distractorItemIds: Object.freeze(['rock']), orderIds: Object.freeze(['social_hello_apple', 'social_good_morning_bread', 'social_hi_cup', 'social_good_afternoon_milk', 'social_hello_cheese', 'social_banana_thanks']) }),
    Object.freeze({ id: 'day-08-prep-kitchen', cefr: 'A2', successesToAdvance: 999, requestItemIds: Object.freeze(['plate', 'cheese', 'milk', 'carrot', 'bread']), distractorItemIds: Object.freeze(['rock', 'tomato']), orderIds: Object.freeze(['wash_plate', 'cut_cheese', 'heat_milk', 'cook_carrot', 'toast_bread_again']) })
  ]),
  roadmap: Object.freeze({
    honestTarget: 'B1 listening/interaction path, not full CEFR certification',
    fullProductNeeds: Object.freeze([
      '700-900 minimum vertical-slice lexical items; 2000+ for robust B1 path',
      '12+ scenario families beyond shop counter',
      'multi-step crafting/placement validators',
      'multiple voices and delayed retention gates',
      'external reading/writing/speaking assessment for full CEFR B1'
    ])
  })
});
