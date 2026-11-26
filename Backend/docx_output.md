## 

**Week # 4	Lecture # 7 &amp; 8**

## KNOWLEDGE REPRESENTATION

## 

| **RELATED VIDEOS ON YOUTUBE**   | **RELATED VIDEOS ON YOUTUBE**   | **RELATED VIDEOS ON YOUTUBE**               | **RELATED VIDEOS ON YOUTUBE**                                        |
|---------------------------------|---------------------------------|---------------------------------------------|----------------------------------------------------------------------|
| **Sr.**                         | **Channel**                     | **Video Name**                              | **URL**                                                              |
| 1                               | Dr Umair Abdullah               | W3-Lec6-1: KR_Data vs. Knowledge            | https://youtu.be/Dy4Tt9TEO00                                         |
| 2                               | Dr Umair Abdullah               | W3-Lec 6-2: KR_Representation Techniques    | https://youtu.be/g8Jc5mIVmXE                                         |
| 3                               | Dr Umair Abdullah               | W4_Lec7-1: KR_Semantic Net                  | https://youtu.be/Rf03InHOmbA                                         |
| 4                               | Dr Umair Abdullah               | W4_Lec7-2: KR_Semantic Net Example 1        | https://youtu.be/dPsxB-IfkGM                                         |
| 5                               | Dr Umair Abdullah               | W4_Lec8: KR_Semantic Net Example 2          | https://youtu.be/xR3Mk-RnMYE                                         |
| 6                               | Azhar Jamil                     | Knowledge Representation &#124; Lecture #28 | https://youtu.be/M4eoRrv3ewc?list=PLnk9LJUIuq-qEkTMJBtOZkmN_0IddoyCE |

## Learning Objectives

1. Understanding the concept of ‘Knowledge’ and differentiating it from ‘data’
2. Understanding the concept of “Knowledge Representation”
3. Knowledge Representation Techniques: Natural Language/Files and Records; Logic Productions Rules; Semantic Nets; Frames; Scripts
4. Semantic Nets Examples

**Assignment #1**

DRAW THE SEMANTIC NETWORK OF THE FOLLOWING INFORMATION AND ALSO REPRESENT THE GIVEN KNOWLEDGE USING LOGIC

“Pakistanis like to play cricket. Nowadays PSL20 of T-20 matches are being played in Pakistan. Final of the PSL will be played in Lahore on 18 March 2020. First semi-final will be played between Multan Sultan and Peshawar Zalmi, while the second semi-final will be played between Karachi kings and Lahore Qalanders. Unfortunately, due to corona virus, these matches will be played without spectators. Corona virus (COVID-19) is a contagious disease, originated from Wuhan China and now has spread to 157 countries. Schools and universities have been closed in many countries due to this virus”

**Knowledge**

Material used for decision making, problem solving, reasoning can be termed as ‘knowledge’.

**Difference between Data and Knowledge**

**Collection of raw facts and figures is called data, this raw material is processed to get useful information. Then using that information, decision making is done. Knowledge is the same material which is already processed, you can say knowledge as stored information.**

There should be ability to reason on the material (knowledge), otherwise it will be merely a garbage. So ability to use the knowledge is the part of knowledge.

| Data                                      | Knowledge                                            |
|-------------------------------------------|------------------------------------------------------|
| Raw facts and figures                     | Preprocessed material                                |
| Simple storage                            | Meaningful storage                                   |
| Efficiency decreases when volume increase | Efficiency increases when knowledge volume increases |
| Less reasoning (Not Being Used)           | More reasoning possible (Being Used)                 |
| Less representational                     | More representational                                |

Data is collection of facts and figures organized for easy/efficient access.

Crude oil  Diesel  Petrol

**Material  Data  Knowledge**

Temporal Reasoning = Time Base Reasoning

TMS = Truth Maintaining System (Justifying new knowledge on the basis of existing knowledge)

Axiom = Statements assumed true.

Meta-Knowledge = Knowledge about knowledge (e.g. index of a book)

Improving an AI system can be done in two directions; firstly, improving the processing system (algorithms in the inference engine of the program) and secondly by enhancing the knowledge base of the system, adding new knowledge, refining existing knowledge.

**Knowledge Representation**

Knowledge representation means how we represent ‘knowledge’ in a system. For example a point is normally represented by two numbers (its X and Y coordinate), similarly every character is represented by an ASCII code value (a meaning full combination of 0’s and 1’s which can be manipulated by the computer). Knowledge representation is concerned storage of material (data) in such a way that it can be used easily, decision making can be done from it and new material can be added to it.

Important knowledge representation issues are *Representational adequacy, Inferential adequacy, Inferential Efficiency, Acquisitional Efficiency.*

There is difference between knowledge and data. If somebody has knowledge of something it means he knows or understands that thing. Any material from which decision making can be done can be termed as knowledge. While on the other hand data is the collection of facts and figures. A suitable example of this would be of a Hafiz-e-Quran. He really has the data of Quran but if he does not understand the real meanings of the Arabic Scripture, it means he don’t have the knowledge (as he is not able to make decisions on the basis of stored material).

Only knowing the meanings of the stored material does not mean that there is knowledge. As if a person learns an English dictionary by heart, he may not be able to speak or understand the English conversation (although he can tell the meaning of every individual English word).

Now you would be better able to understand the meanings of knowledge representation (KR). KR means organizing the ‘knowledge’ in the system such that the system knows what does this knowledge means, system should be able to make reasoning out of it (make decisions). And it should be able to add new material for future use. These are some basic properties of an actual AI system.

There are several ways to represent the knowledge, like:

- Natural Language
- Files/records
- Logic
- Rules/Production rules
- Semantic nets
- Frames/ Scripts

We shall discus these one by one, there exact nature and their possibility of being used for an AI system.

**NATURAL LANGUAGE:**

Humans represent knowledge in the form of natural languages, like English Urdu German etc. But it is very difficult to represent the knowledge in a system in natural language. There are several reasons, it is ambiguous i.e. different words have different meanings in different contexts. For example the sentence “Girl Guide Fish” have different meanings with respect to the individual meanings of word. Natural languages are non-uniform i.e. different areas have different vocabulary even of the same language. It would not be easy for the system to understand and make reasoning/logic out of the natural language. Increase in the volume will decrease the efficiency of reasoning. Therefore it is not possible to represent the knowledge in natural language inside a system.

**FILES/RECORDS:**

Files and records are suitable for representing/ storing the huge volumes of data in system but not suitable for representing the knowledge. It would not be easy for the system to make decision or logic or reasoning out of the database (especially when the volume of data increases).

**LOGIC:**

This is the first way of representing the knowledge in a system. AI system can use the material for reasoning and decision making. From simple strings to long paragraphs are stored in the form of premises, using these premises system make conclusions and can make the decision automatically. Prolog (PROgramming in LOGic) use this type of knowledge representation.

Symbols used in logic are given below according to their precedence:

¬ negation,  ^  congestion (and), ∨ disjunction (or), ⇒ implication, ⇐ reverse-implication,  ⇔  equivalence.

Examples :

Premises 1	  If *somebody* lives in Lahore then *somebody* lives in Pakistan

Premises 2	  Jamil lives in Lahore

###### System can conclude a new correct inference

Conclusion	∴Jamil lives in Pakistan

If first two premises are entered the system can automatically make the third conclusion. Collectively it is called *argument*.

**RULES/ PRODUCTION RULES:**

A production rule is just a statement in the form “if these conditions holds then do these things”.

Then Expressions

Condition

Rule based systems: depict knowledge using if..then rules. A production system provide pattern directed problem control of problem solving process. Production system is  an AI system which contains a set of production rules, a working memory and a recognize-act control cycle.

AI programming languages and environments are designed to support this iterative development methodology. In pure production system, for example, the modification of a single rule has no global syntactic side effects. Rules may be added or removed without requiring further changes to the larger programs.

In GPS and Eliza, knowledge is represented in the form of rules. In GPS rules are implemented as structures while in Eliza rules are implemented as list of lists of symbols. In Eliza there is not true knowledge since each rule was being treated individually (there was now logical link between rules).

One good thing in this type of knowledge representation is that it make no distinction between data and code. The control of execution is stored in the knowledge (as is GPS one operator calls the other operator). While in other (following) knowledge representation techniques knowledge is kept separate from the code.

In Artificial Intelligence this difference of knowledge and code is the main hurdle in machine learning.

Example:

<!-- image -->

Consider the simple electric circuit above. Some rules for determining where the fault may be are:

```
if
    light-switch-1 is on and
    light-1 is not-working and
    fuse-1 is intact
then
    light-1 is faulty.

if
    heater is working
then
    fuse-1 is intact
```

###### Advantages of using Rules

- Easy to understand, to modify and maintain.
- Inference and explanation easily produced.
- Uncertainty is easily combined with rules.
- Good for procedural knowledge. suits wide range of heuristic knowledge.

###### 

###### Disadvantages of using Rules

- Complex knowledge requires many rules.
- used even when there are more appropriate methods.
- search limitations when there are many rules.

**SEMANTIC NETS:**

Means of structuring and exhibiting the structure in knowledge. In a network, pieces of knowledge are clustered together into coherent semantic groups. They are a graphical representation of knowledge showing relationships between objects. It is suitable for declarative knowledge and is an excellent visual way to represent knowledge.

A network in which nodes represent objects or concepts and directed arcs represent relation between them.

It is Fancy data structure: Lot depends on program that maintains it. [Ross Quillian Late 60’s].

IsA

Beryl

IsA

Has Part

IsA

Golden Eagle

Wings

Has Part

Eagle

Bird

Two Legs

Can have simple rules about ‘Isa’ arcs that would let program retrieve deduction that “Beryl is a bird” etc. Beryl owning a nest from March to September becomes complicated this involve:

Ownership, thing, start time, end time i.e. a predicate with four arguments. Whereas conventional arcs have two arguments need a “case frame” with a set of outgoing arcs --- form a template.

Owns

IsA

Thing

IsA

IsA

IsA

IsA

Owner

Object-1

Ownership

Situation

Eagle’s nest

Nest

Spring

Time

Autumn

Start time

End time

IsA

Beryl

IsA

Has Part

IsA

Golden Eagle

Wings

Has Part

Eagle

Bird

Two Legs

Links sometime lead to problem:

IsA

Has Part

IsA

Study

Studied by

IsA

IsA

Beryl

Golden Eagle

### Bird

Wings

Endangered

Species

Naturalist

Person

ISA is used to represent both Membership of class and properties of class, which may lead to “Nigel studies Beryl” which may be wrong i.e. Beryl is not an endangered species, just a member of one class (Golden eagle).

###### 

###### Advantages of semantic networks

- Flexible
- Economical
- Function similarly to human information storage.

###### Disadvantages of Semantic Networks

- No standard exists.
- Problems with exceptions in inheritance.
- Facts placed inappropriately cause problems.
- Representing procedural knowledge is a big a problem.

#### 

#### Inference in a Semantic Net

Basic inference mechanism: follow links between nodes.

Two methods to do this:

Intersection search

-- the notion that spreading activation out of two nodes and finding their intersection finds relationships among objects. This is achieved by assigning a special tag to each visited node.

Many advantages including entity-based organization and fast parallel implementation. However very structured questions need highly structured networks.

Inheritance

-- the Isa and instance representation provide a mechanism to implement this.

Inheritance also provides a means of dealing with default reasoning. E.g. we could represent:

- Eagles are birds.
- Typically birds fly and have wings.

In making certain inferences we will also need to distinguish between the link that defines a new entity and holds its value and the other kind of link that relates two existing entities. Consider the example shown where the height of two people is depicted and we also wish to compare them.

We need extra nodes for the concept as well as its value.

<!-- image -->

Fig. [12](http://www.cs.cf.ac.uk/Dave/AI2/node61.html#figdefault#figdefault) Two heights

Special procedures are needed to process these nodes, but without this distinction the analysis would be very limited.

<!-- image -->

Fig. [12](http://www.cs.cf.ac.uk/Dave/AI2/node61.html#figdefault#figdefault) Comparison of two heights

∈

- Set-membership relation…. ∈

John

Employee

- Subset relationship …. IsA

IsA

Employee

Person

∈

John

Event # 1

Tom

Punching

Agent

Object

- Events by “Case Frames”
- N-arg relations (with n&gt;2) represented by creating an entity or case frame to stand for n-arg relationship e.g. machine uses 20 Parts-A

IsA

No. of parts used

Machine

Part-use

Part

20

Part-of

**Punching Example:** John punched Tom at the office around 10 AM. Tom is Manager of Johan, therefore Tom has fired the John from the job.

IsA

Manager-of

IsA

∈

∈

Object

∈

John

Event # 1

Tom

Punching

Agent

IsA

Employee

Person

Managers

**SEMANTIC NETS AND PROPERTY LISTS (AN EXAMPLE)**

Pakistanis love to play cricket. Ali lives in Pakistan. He also play cricket. He is a student of BSCS at BIIT, which belongs to PMAS-AAUR. He gets up at 8 A.M, goes to university and in the evening he plays cricket. During night he studies and listen FM.

Is a

Pakistan

Country

Person

Living in

Is a

Is a

Love to Play

Pakistani

Cricket

Student

Is a

Plays

Is a

At Time

In evening

At Time

Student of

Study at

Ali

BIIT

BCSE

Belongs to

Gets up&amp; Goes

During night

UAAR

8 A. M.

Listen

Study

Is a

Night

At Time

To

FM

University

Is a

Radio Channel

**Representation in Logic:**

(love-to-play	Pakistanis		Cricket)

(is-a			Pakistani		person)

(lives-in  		Pakistani		Pakistan)

(is-a			Pakistan  		Country)

(is-a			Ali	 		(Pakistani  Student))

(is-a			Student			Person)

(in-evening		Ali			(  “Plays Cricket”  ..))

(During-night	Ali			(  “Study”    “listen FM”  ..))

(is-a			FM				‘Radio-channel)

(gets-up-at		Ali			‘8:00-A.M.)

(goes-t		Ali			University)

(Study-in		Ali			BIIT)

(belongs-to		BIIT			PMS-AAUR)

(is-a			PMS-AAUR		University)

##### An Other Example

The semantic network below describes the situation depicted by the blocks in the upper part of the picture where we have a table supporting a blue block which in turn supports a yellow block.

<!-- image -->

Representation of the same knowledge in the form of LOGIC:

```
(is-a  	   	table-1 	table)          ; table-1 is a table
(is-a      	block-1 	block)
(color 	   	block-1 	blue)             ; block-1 is blue
(supported-by  block-1 	table-1)    ; block-1 is supported by the table
(is-a  		block-2 	block)
(color  	block-2 	yellow)
(supported-by 	block-2 	block-1)    ; block-2 is supported by the block-1
```