type QuestionPrompt = {
  number: number;
  prompt: string;
};

export type ReadingQuestion = QuestionPrompt & (
  | { type: "mcq_single"; options: readonly string[] }
  | { type: "tfng"; variant: "TFNG" | "YNNG" }
  | { type: "gap_fill" }
);

type QuestionGroup = {
  instruction: string;
  questions: readonly ReadingQuestion[];
};

type Passage = {
  title: string;
  paragraphs: readonly string[];
  groups: readonly QuestionGroup[];
};

export const readingExam = {
  durationSeconds: 60 * 60,
  passages: [
    {
      title: "Rooftop farming in growing cities",
      paragraphs: [
        "When a group of residents in an industrial district proposed turning a warehouse roof into a farm, many of their neighbours assumed that the idea was purely decorative. Yet the residents had a practical goal. The neighbourhood had lost its fresh food market, and buying vegetables meant a long bus ride. A small rooftop plot could not replace the market, but it could make fresh produce easier to find and give local students a place to learn how food grows.",
        "The first obstacle was structural. Engineers examined the concrete deck and calculated how much extra weight it could carry after a week of rain. Ordinary garden soil, which becomes heavy when wet, was ruled out. The crew tested a lightweight growing medium made with compost and porous minerals, then distributed the beds across the strongest parts of the building. The plan also left clear paths for maintenance teams and emergency services.",
        "Water was the next concern. During the first summer, volunteers watered every bed by hand, often in the middle of the day. Much of the water evaporated before it reached the roots. The following season, a drip irrigation system delivered small amounts directly to the plants in the early morning. Rainwater tanks supplied part of the demand, but their capacity was limited by the weight that the roof could support.",
        "Crop choice mattered as much as the design of the beds. Herbs and leafy vegetables were chosen for the most exposed areas because they could be harvested regularly. Tomatoes grew behind low wind barriers and took longer to produce their first crop. Some plants familiar from suburban allotments performed poorly in the exposed conditions, even when they had thrived a few streets away at ground level.",
        "Researchers measured temperatures inside the warehouse and compared them with those in a nearby building that had a bare roof. On sunny afternoons, the upper floor of the warehouse was often cooler. The researchers cautioned that this finding could not be applied to all buildings. Roof colour, insulation, shade and the layout of rooms all had a role in determining how much heat reached the occupants.",
        "The project changed its distribution system after its first harvest. At first, produce went straight to a weekly stall, so unsold vegetables spoiled on hot days. A community kitchen then agreed to take surplus crops on the day they were picked. That agreement reduced waste and made the stall more reliable, since the growers could bring smaller quantities without worrying about finding a home for the rest.",
        "Managing the farm also required regular work that visitors rarely noticed. A coordinator kept a schedule for cleaning drains, checking the irrigation lines and training new volunteers. When several experienced volunteers moved away, the coordinator paired each newcomer with someone who knew the roof. The system took time to organise, but it also made routine tasks easier to hand over from one season to the next.",
        "Other districts have asked whether the warehouse model can be repeated. The organisers now start each conversation with questions about building condition, ownership and who would maintain the farm. A rooftop with excellent sunlight may be unsuitable if no one can guarantee safe access. The point, they argue, is to find a combination of conditions that the people responsible for a roof can sustain over many years.",
      ],
      groups: [
        {
          instruction: "Choose the correct letter, A, B, C or D.",
          questions: [
            { number: 1, type: "mcq_single", prompt: "What was an early reason for starting the rooftop farm?", options: ["To improve access to fresh food", "To build a new bus station", "To replace all nearby food shops", "To increase warehouse storage"] },
            { number: 2, type: "mcq_single", prompt: "What did the engineers check before the beds were installed?", options: ["The cost of produce", "The age of the volunteers", "How much weight the roof could support", "The size of the nearest market"] },
          ],
        },
        {
          instruction: "Do the statements agree with the information in the passage? Choose True, False or Not Given.",
          questions: [
            { number: 3, type: "tfng", variant: "TFNG", prompt: "The original beds were filled with ordinary garden soil." },
            { number: 4, type: "tfng", variant: "TFNG", prompt: "The volunteers received a daily allowance for their work." },
          ],
        },
        {
          instruction: "Complete each sentence below. Choose NO MORE THAN TWO WORDS from the passage for each answer.",
          questions: [
            { number: 5, type: "gap_fill", prompt: "The farm used ___ to deliver water directly to plants." },
            { number: 6, type: "gap_fill", prompt: "A ___ agreed to take vegetables that were left over." },
          ],
        },
      ],
    },
    {
      title: "Bringing rivers back to daylight",
      paragraphs: [
        "Under the roads of many cities, streams still follow routes that were drawn on maps centuries ago. Builders diverted some of them through pipes to make room for streets and factories. In recent years, several councils have exposed short stretches of these waterways in a process called daylighting. The goal is often to make flooding easier to manage while giving residents access to a part of their landscape that had become invisible.",
        "The work usually begins with an investigation of what lies underground. Records sometimes show a pipe running several metres from its actual position. Old maps are compared with surveys to find utility cables, sewers and foundations. Because moving services can add expense to a project, teams may decide to expose part of the original stream and build a new channel beside the rest.",
        "A restored river is not simply an uncovered pipe. Engineers need to give water enough space to rise during heavy rain. They may widen the channel or shape shallow areas so that high water can spread across planted banks. In dry weather, those same banks become part of a public park. Paths are placed where visitors can remain near the water without compacting the soil around young plants.",
        "The best results are usually planned with residents. In one district, shop owners worried that construction would keep customers away. The council introduced signs showing which businesses remained open and adjusted delivery times during the work. Other residents asked for shady places to sit and were encouraged to take part in a walk along the proposed route before the detailed plans were drawn.",
        "According to the project team, a network of small interventions can be more useful than a single large park. They argue that a restored stream should be linked to nearby habitat, including roadside planting and public gardens. Birds and insects may be able to move between these sites even where sections of the original stream remain underground. These connections also give people several ways to reach the water on foot.",
        "Measuring the outcome requires patience. Plant diversity is recorded each year, while gauges show how the water level responds to different kinds of rainfall. The team warns against drawing conclusions from a single storm because the force of rainfall varies across the city. They compare data over several years and use it to decide whether to adjust the shape of the banks or change the mix of plants.",
        "The original purpose of covering a stream is worth remembering. Where thirsty industries once needed space for factories, modern districts may need room for housing or transport. The team argues that decisions about land should make space for water early in the planning process. Once new foundations are in place, even a small change to the route of a channel becomes harder to make.",
        "Daylighting is therefore a choice about how an area will be used as well as an engineering project. A path that looks attractive on a map needs entrances that people can reach easily. A planted bank needs enough room for maintenance crews to work safely. Each of these details affects whether the finished site can provide the benefits that brought the council and residents together in the first place.",
      ],
      groups: [
        {
          instruction: "Do the statements agree with the views of the project team? Choose Yes, No or Not Given.",
          questions: [
            { number: 7, type: "tfng", variant: "YNNG", prompt: "Several connected green spaces can be more useful than a single large park." },
            { number: 8, type: "tfng", variant: "YNNG", prompt: "Measurements from one storm are sufficient to evaluate the project." },
          ],
        },
        {
          instruction: "Choose the correct letter, A, B, C or D.",
          questions: [
            { number: 9, type: "mcq_single", prompt: "Why are old maps compared with new surveys?", options: ["To measure rainfall", "To locate underground infrastructure", "To plan delivery hours", "To choose native plants"] },
            { number: 10, type: "mcq_single", prompt: "What did the council do to help shops during construction?", options: ["Moved them to a new park", "Changed which products they sold", "Advertised a city-wide street festival", "Put up signs and adjusted delivery times"] },
          ],
        },
        {
          instruction: "Complete each sentence below. Choose ONE WORD from the passage for each answer.",
          questions: [
            { number: 11, type: "gap_fill", prompt: "Shallow areas let high water spread across planted ___." },
            { number: 12, type: "gap_fill", prompt: "The team uses ___ to see how the water level responds to rainfall." },
          ],
        },
      ],
    },
  ],
} satisfies { durationSeconds: number; passages: Passage[] };

export const writingExam = {
  durationSeconds: 40 * 60,
  minWords: 250,
  title: "University courses",
  prompt: "Some university students want to study subjects outside their main field. Others believe they should spend all their time studying for their qualification.",
  task: "Discuss both views and give your own opinion.",
  instructions: "Give reasons for your answer and include any relevant examples from your own knowledge or experience.",
};

// Mock data chưa có UUID câu hỏi; tự lưu (T-023) cần questionId ổn định. Sprint 2 dùng id thật từ SafeExamDto.
export const readingQuestionId = (number: number) => `reading-q${number}`;
export const WRITING_QUESTION_ID = "writing-task2-essay";
