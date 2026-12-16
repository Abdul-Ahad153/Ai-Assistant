"""Training phrases for each skill, in English and Hinglish.

{slots} are filled with random values from SLOTS, so the model learns the shape
of a request and not one particular city or song.
"""

SLOTS = {
    "site": "google youtube gmail facebook instagram whatsapp twitter linkedin github netflix amazon flipkart spotify "
            "reddit chatgpt maps drive hotstar zomato swiggy wikipedia stackoverflow canva notion telegram irctc".split(),
    "city": ["hyderabad", "delhi", "mumbai", "london", "new york", "tokyo", "bangalore", "chennai", "dubai", "paris",
             "pune", "kolkata", "berlin", "sydney", "copenhagen", "amsterdam", "lucknow", "toronto"],
    "song": ["arijit singh songs", "lofi music", "kesariya", "shape of you", "cricket highlights", "tom and jerry",
             "ar rahman", "python tutorial", "old hindi songs", "a comedy video", "workout music", "believer",
             "a guitar lesson", "carryminati", "coldplay", "travel vlogs"],
    "topic": ["best laptops under 50000", "jobs in hyderabad", "react interview questions", "cheap flights to goa",
              "biryani recipe", "ielts coaching", "how to tie a tie", "new phones", "masters in denmark",
              "gym near me", "used bikes", "data analyst salary", "ipl schedule", "running shoes"],
    "thing": ["albert einstein", "virat kohli", "the taj mahal", "photosynthesis", "black holes", "machine learning",
              "apj abdul kalam", "blockchain", "the mughal empire", "isro", "shah rukh khan", "quantum computing",
              "the eiffel tower", "gravity", "marie curie", "bitcoin", "the moon", "india"],
    "n": ["2", "3", "5", "7", "10", "12", "15", "20", "25", "30", "45", "50", "64", "90", "100", "250", "999", "1500"],
    "op": ["+", "-", "*", "/", "plus", "minus", "times", "divided by", "into", "multiplied by", "x"],
    "unit": ["seconds", "minutes", "minute", "min", "hours", "hour", "sec"],
    "clock": ["6 pm", "7 am", "8:30 pm", "5 o'clock", "9 am", "10:15"],
    "task": ["call mom", "buy milk", "drink water", "submit the report", "pay the bill", "go to the gym", "take medicine",
             "email the recruiter", "study", "check the oven", "finish the readme"],
    "units": ["km to miles", "kg to pounds", "cm to inches", "celsius to fahrenheit", "litres to gallons", "feet to metres",
              "gb to mb", "dollars to rupees", "usd to inr", "euros to rupees", "inr to usd", "pounds to kg", "miles to km",
              "metres to feet", "grams to ounces", "pounds to rupees", "dirhams to rupees"],
    "word": ["ephemeral", "resilient", "ubiquitous", "pragmatic", "candid", "meticulous", "ambiguous", "serendipity", "novel"],
    "name": ["study mode", "work mode", "good night", "morning", "party time", "gym time", "focus", "movie night"],
    "day": ["christmas", "diwali", "new year", "25 december", "1 january", "my birthday", "eid", "15 august"],
}

EXAMPLES = {
    "open": """open {site}|open {site} please|can you open {site}|launch {site}|go to {site}|take me to {site}|start {site}
        |{site} kholo|{site} khol do|{site} khol de bhai|{site} open karo|{site} chalu karo|open the {site} website|visit {site}|{site} website kholna
        |open up {site} for me|show me {site}|i want to open {site}|bring up {site}|zara {site} kholo""",
    "youtube": """play {song}|play {song} on youtube|{song} chalao|{song} bajao|{song} laga do|youtube pe {song} chalao|play some {song}
        |search youtube for {song}|watch {song}|i want to listen to {song}|put on {song}|{song} sunao|{song} play karo|{song} dikhao youtube par
        |find {song} on youtube|show me videos of {song}|gaana bajao|play a song|play music|koi gaana laga do|video chalao {song}|{song} sunna hai""",
    "search": """search for {topic}|google {topic}|search {topic} on google|look up {topic}|find {topic}|{topic} search karo
        |{topic} google karo|google pe {topic} dhundo|{topic} dhundo|find me {topic}|search the web for {topic}|{topic} khojo|web search {topic}
        |can you search {topic}|{topic} ke baare mein search karo|look for {topic} online|search online {topic}|{topic}""",
    "weather": """weather in {city}|what is the weather in {city}|how is the weather today|will it rain in {city}|will it rain tomorrow|{city} weather
        |{city} ka mausam|{city} ka mausam kaisa hai|aaj mausam kaisa hai|kal baarish hogi kya|{city} mein baarish hogi|temperature in {city}|how hot is it in {city}
        |is it cold in {city}|weather forecast for {city}|do i need an umbrella|{city} mein kitni garmi hai|mausam batao|weather tomorrow in {city}
        |what's it like outside|{city} temperature|is it going to rain today|kya aaj thand hai|should i carry an umbrella today|kal ka mausam""",
    "timer": """set a timer for {n} {unit}|timer for {n} {unit}|{n} {unit} timer|start a {n} {unit} timer|remind me to {task} in {n} {unit}|remind me in {n} {unit}
        |remind me to {task} at {clock}|remind me at {clock} to {task}|{n} {unit} baad yaad dilana|{n} {unit} ka timer lagao|{n} {unit} baad {task} yaad dilana
        |wake me up at {clock}|wake me in {n} {unit}|set an alarm for {clock}|{clock} ka alarm lagao|{clock} baje yaad dilana|alarm at {clock}|cancel the timer|stop the timer
        |cancel my reminder|timer band karo|timer hatao|count down {n} {unit}|how much time is left|timer mein kitna time bacha hai|stop the alarm|alarm laga do {clock}""",
    "list": """add {task} to my list|add {task} to my to do list|put {task} on my list|{task} list mein daalo|{task} list mein add karo|show my list|what is on my list
        |what do i have to do|show my tasks|meri list dikhao|list dikhao|mujhe kya karna hai|mark {task} as done|{task} is done|i finished {task}|{task} ho gaya
        |remove {task} from my list|delete {task} from the list|{task} list se hatao|clear my list|list saaf karo|new task {task}|note down {task}|{task} note karo|i need to {task}
        |empty my to do list|likh lo {task}|read my to do list|add a task {task}|my tasks""",
    "maths": """what is {n} {op} {n}|{n} {op} {n}|calculate {n} {op} {n}|how much is {n} {op} {n}|{n} {op} {n} kitna hota hai|{n} {op} {n} karo|{n} percent of {n}
        |what is {n}% of {n}|{n}% of {n}|square root of {n}|{n} squared|{n} ka square root|{n} ka {n} percent|solve {n} {op} {n} {op} {n}|{n} to the power of {n}|{n} {op} {n} {op} {n}
        |calculator|open calculator|calculator kholo|work out {n} {op} {n}|{n} aur {n} jodo|do the maths {n} {op} {n}|({n} + {n}) * {n}|{n} ka {n} pratishat|cube of {n}|what's {n} {op} {n}""",
    "convert": """convert {n} {units}|{n} {units}|how many {units} is {n}|{n} {units} kitna|{n} {units} mein badlo|what is {n} {units}|change {n} {units}
        |{n} {units} conversion|{n} dollar kitne rupees|{n} km mein kitne miles|how much is {n} dollars in rupees|{n} usd in inr|{n} kg in pounds|{n} celsius in fahrenheit
        |{n} feet in cm|how many km in {n} miles|{n} euro in rupees|dollar ka rate|exchange rate {units}|{n} inches in cm|{n} litre mein kitne gallon|{n} dollar ko rupees mein""",
    "clock": """what time is it|what's the time|time batao|kitne baje hain|time kya hua hai|what is the date|what's today's date|what day is it|aaj kya tarikh hai|aaj kaunsa din hai
        |time in {city}|what time is it in {city}|{city} mein kitne baje hain|{city} mein time kya hai|current time|today's date|aaj ki date|how many days until {day}|days until {day}|days left for {day}
        |{day} mein kitne din baaki hain|{day} kab hai|when is {day}|how long until {day}|tell me the time|abhi kya time hai|which day is today|local time in {city}""",
    "facts": """who is {thing}|what is {thing}|tell me about {thing}|{thing} kaun hai|{thing} kya hai|{thing} ke baare mein batao|explain {thing}|who was {thing}|what are {thing}
        |{thing} wikipedia|wikipedia {thing}|information about {thing}|i want to know about {thing}|{thing} kya hota hai|give me facts on {thing}|describe {thing}|{thing} kaun the
        |do you know about {thing}|what do you know about {thing}|{thing} samjhao|who invented the telephone|capital of france|where is {thing}|history of {thing}""",
    "define": """define {word}|meaning of {word}|what does {word} mean|{word} meaning|{word} ka matlab|{word} ka matlab kya hai|definition of {word}|{word} ka meaning batao|what is the meaning of {word}
        |{word} means what|synonyms of {word}|dictionary {word}|{word} matlab|explain the word {word}|another word for {word}|{word} definition|what's the definition of {word}""",
    "joke": """tell me a joke|joke sunao|make me laugh|ek joke sunao|say something funny|koi chutkula sunao|another joke|i am bored|bore ho raha hoon|hasao mujhe|ek aur joke|do you know any jokes
        |kuch funny bolo|cheer me up|give me a joke|mazedaar baat sunao|tell me something funny|got any jokes|joke|chutkula""",
    "chance": """flip a coin|toss a coin|coin flip|sikka uchalo|roll a dice|roll a die|dice roll|paasa phenko|heads or tails|pick a number between {n} and {n}|random number|random number from {n} to {n}
        |generate a password|make me a strong password|password banao|new password|toss karo|roll two dice|choose between {task} and {task}|pick one {city} or {city}|{city} or {city}|coin toss
        |koi number batao {n} se {n} ke beech|decide for me {task} or {task}|should i {task} or {task}""",
    "teach": """when i say {name} open {site}|when i say {name} play {song}|when i say {name} set a timer for {n} {unit} and open {site}|jab main bolu {name} to {site} kholo
        |jab main kahu {name} toh {song} chalao|learn a new command|teach you a new command|i want to teach you something|show my commands|what have i taught you|forget {name}|forget the command {name}
        |delete the routine {name}|{name} bhool jao|create a routine|make a shortcut called {name}|whenever i say {name} open {site}|if i say {name} play {song}|naya command sikho|meri commands dikhao""",
    "chat": """hello|hi|hey|hey nexus|hello nexus|good morning|good evening|namaste|salaam|assalamualaikum|how are you|kaise ho|kya haal hai|thank you|thanks|shukriya|dhanyavaad|who are you|what is your name
        |tum kaun ho|tumhara naam kya hai|who made you|kisne banaya tumhe|what can you do|help|help me|kya kya kar sakte ho|bye|goodbye|alvida|good night nexus|my name is rahul|call me sara|mera naam ahmed hai
        |you are awesome|great job|i love you|you are smart|well done|are you a robot|are you real|what's up|nice|ok|what's my name|mera naam kya hai|bahut badhiya|mast hai yaar|what are your skills|yaar sun""",
}

# Written separately and never used in training. One skill per line.
TEST = {
    "open": "could you pull up gmail for me|pinterest kholo na|head over to amazon|bhai github khol|get me to linkedin|quora open kar do|launch discord|medium.com",
    "youtube": "put some honey singh on|badshah ka naya gaana laga|i feel like hearing some jazz|play the interstellar soundtrack|thoda sufi music chala do|watch standup comedy|bollywood party mix bajao|play despacito",
    "search": "find second hand cars in pune|google the cheapest web hosting|look up visa requirements for germany|search resume templates|government jobs dhundo|search for good biryani places|find me a python course online|laptop repair shops search karo",
    "weather": "is it raining in seattle|jaipur mein garmi kitni hai|do i need a jacket in shimla tomorrow|how's the weather looking in rome|aaj baarish hogi kya|forecast for goa this week|kal dhoop niklegi|is it sunny in cairo",
    "timer": "ping me in 40 minutes|remind me to turn off the stove in 8 minutes|subah 6 baje utha dena|give me a 90 second countdown|set alarm 7:45 am|1 ghante baad yaad dila dena|remind me to stretch after 30 minutes|cancel all timers",
    "list": "add eggs and bread to my shopping list|put dentist appointment on the to do list|aaj ke kaam dikhao|tick off laundry|what's left on my list|doodh lana list mein likho|delete everything from my list|jot down renew passport",
    "maths": "what's 18 percent of 2400|144 divided by 12|45 guna 6 kitna hai|7 times 8 plus 4|square root of 625|2 to the power 10|1200 mein se 350 ghatao|how much is 15% of 899",
    "convert": "how many pounds is 72 kg|100 dollars in indian rupees|6 feet kitne cm hote hain|convert 37 celsius into fahrenheit|5 miles in kilometres|250 ml to cups|20 pounds sterling to inr|2 tb in gb",
    "clock": "got the time|abhi kitna baja hai|what time is it in san francisco right now|is today wednesday|how many days left till new year|aaj tarikh kya hai|what's the date today|time in singapore",
    "facts": "who is sundar pichai|tell me something about the indus valley|what is nuclear fusion|rabindranath tagore kaun the|explain inflation to me|what is the great barrier reef|chandrayaan ke baare mein bata|who was alan turing",
    "define": "what's the meaning of benevolent|lucid ka matlab batao|define entropy|what does verbose mean|obsolete meaning in english|give me the definition of stoic|arrogant ka meaning kya hota hai|synonym for happy",
    "joke": "crack a joke|got something funny for me|ek mast joke suna de|i need a laugh|mood kharab hai hasa do|tell another one of your jokes|know any good jokes|chutkula suna yaar",
    "chance": "flip a coin for me|give me a random number from 1 to 50|throw a dice|heads ya tails|create a secure password|pizza or burger|toss kar do|pick between red and blue",
    "teach": "when i say chill time play lofi beats|jab main bolu exam mode to timer lagao|what commands did i teach you|forget the gym time routine|whenever i say office open gmail|teach nexus a command|delete my chill time command|if i say lunch remind me in 30 minutes",
    "chat": "hey there|kya chal raha hai|thanks a lot nexus|what all can you do|who built you|see you later|call me zoya|tu kaisa hai",
}


def phrases(text):
    return [p.strip() for p in text.split("|") if p.strip()]
