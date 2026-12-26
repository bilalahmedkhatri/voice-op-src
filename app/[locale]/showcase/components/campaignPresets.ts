export interface CampaignPreset {
  id: string;
  name: string;
  platform: string;
  json: any;
}

export const PRESETS: CampaignPreset[] = [
  {
    id: 'reels-7day',
    name: '7-Day Viral Reels Plan',
    platform: 'Facebook & Instagram',
    json: {
      theme: 'High-Retention Short Form Masterclass',
      platform: 'meta',
      page_name: 'Tech Creator Lab',
      daily_capacity: 'Automate 1 to 10 posts per day',
      content_plan: [
        {
          day: 1,
          theme: 'The 3-Second Hook Rule',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'If your video doesnt grab them in 3 seconds, they are gone.',
            caption: 'Mastering the first 3 seconds of any Reel. Here is the formula that top creators use daily #CreatorTips #ViralReels #Growth',
            script: 'Stop introducing yourself in the first line. Start with the payoff, create visual tension, and deliver the punchline in the first three seconds.',
            tags: ['#CreatorTips', '#ViralReels', '#ShortsGrowth', '#RetentionHacks'],
            status: 'ready',
          }],
        },
        {
          day: 2,
          theme: 'Audio Pacing & Dynamic Voices',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'Why bad audio ruins good videos faster than bad lighting.',
            caption: 'Audio is 50% of your video. Use multi-model voiceovers to keep pacing crisp and punchy #AudioAI #EditingHacks #SoundDesign',
            script: 'Viewers will forgive a 720p blurry camera, but they will instantly swipe away if your audio is muffled, quiet, or monotone. Use neural studio voiceovers to keep energy high.',
            tags: ['#AudioAI', '#VoiceoverStudio', '#SoundDesign', '#EditingTricks'],
            status: 'ready',
          }],
        },
        {
          day: 3,
          theme: 'Pattern Interrupt Visuals',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'The 4-second scroll reset trick you must steal.',
            caption: 'How to eliminate retention drop-off in your Reels with effortless visual pattern interrupts #ContentStrategy #VideoEditing #ReelsAlgorithm',
            script: 'Every 4 seconds, change zoom level, insert a b-roll pop, or flash a kinetic caption. The human brain craves novelty, so give it a reason to keep watching.',
            tags: ['#PatternInterrupt', '#VideoEditing', '#ReelsAlgorithm', '#CapCut'],
            status: 'ready',
          }],
        },
        {
          day: 4,
          theme: 'Story Arc in 30 Seconds',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'Nobody cares about your tips until you tell this story.',
            caption: 'The 30-second storytelling framework that turns passive scrollers into loyal followers #Storytelling #PersonalBrand #SocialGrowth',
            script: 'Start with an unexpected mistake you made last week. Show the struggle in 10 seconds, the breakthrough in 10 seconds, and the actionable takeaway at the end.',
            tags: ['#Storytelling', '#PersonalBrand', '#SocialGrowth', '#CreatorLife'],
            status: 'ready',
          }],
        },
        {
          day: 5,
          theme: 'Contrarian Industry Takes',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'Stop posting every single day because it is killing your reach.',
            caption: 'Quality vs Quantity in 2026. Why strategic batching beats daily creator burnout #SocialMediaTips #AlgorithmSecrets #Strategy',
            script: 'The algorithm doesnt reward endless mediocre spam. Three high-retention, hyper-polished Reels per week will consistently outperform daily low-effort posts.',
            tags: ['#ContentMarketing', '#SocialMediaTips', '#AlgorithmSecrets', '#ViralGrowth'],
            status: 'ready',
          }],
        },
        {
          day: 6,
          theme: 'The Looping Ending Secret',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'This 1 seamless trick doubles your total watch time.',
            caption: 'Infinite looping Reel formula. Keep retention above 100% with this simple seamless transition #LoopingReel #ReelsHack #RetentionSecret',
            script: 'Match the last word of your outro directly with the first word of your hook. When the Reel restarts, viewers wont even realize they started watching it twice.',
            tags: ['#LoopingReel', '#ReelsHack', '#RetentionSecret', '#VideoTricks'],
            status: 'ready',
          }],
        },
        {
          day: 7,
          theme: 'High-Converting Micro CTA',
          posts: [{
            post_number: 1,
            format: 'video',
            hook: 'The comment keyword trick that generated 1,400 leads.',
            caption: 'Stop losing clicks to bio links. Turn comments into automated engagement loops #Automation #LeadGen #InstagramTips',
            script: 'Never say link in bio. Instead, tell them to comment a specific keyword like SCRIPT, and have your automated messenger deliver the resource instantly.',
            tags: ['#LeadGeneration', '#InstagramMarketing', '#Automation', '#CommentGrowth'],
            status: 'ready',
          }],
        },
      ],
    },
  },
  {
    id: 'youtube-strategy',
    name: 'YouTube Documentary Strategy',
    platform: 'YouTube Long-Form & Shorts',
    json: {
      title: 'The Silent Architecture of Generative AI',
      channel: 'Future Horizon',
      category: 'Science & Technology',
      target_audience: 'AI Developers, Tech Enthusiasts, Founders',
      content_strategy: {
        long_video: {
          id: 'long_1',
          type: 'long_video',
          title: 'How Neural Weights Actually Reason (Full Documentary)',
          duration: '12:40',
          format: '16:9',
          description:
            'An investigative deep dive into latent space geometry, multi-head attention mechanisms, and how modern transformer architectures synthesize human-like reasoning without consciousness.',
          script:
            'Beyond the hype and chatbot interfaces lies a massive multi-dimensional matrix of mathematical weights working in parallel. Every token you enter is transformed into a high-dimensional vector, navigating billions of floating-point computations in milliseconds. In this documentary, we disassemble the internal machinery of modern frontier models.',
          tags: ['#AIArchitecture', '#DeepLearning', '#NeuralNetworks', '#Documentary', '#FutureHorizon'],
          status: 'ready',
        },
        shorts: [
          {
            id: 'short_1',
            type: 'short',
            title: 'The Transformer Translation Myth',
            hook: 'Did you know transformers were invented for translation, not chat?',
            duration: '0:45',
            format: '9:16',
            description:
              'The untold story of the 2017 Google paper that accidentally triggered the modern AI revolution.',
            script:
              'In 2017, Google researchers never intended to build ChatGPT. "Attention Is All You Need" was strictly an experiment to make Google Translate faster. Here is how that machine translation paper accidentally birthed general reasoning.',
            tags: ['#AIFacts', '#Transformers', '#TechHistory', '#ShortsViral'],
            status: 'ready',
          },
          {
            id: 'short_2',
            type: 'short',
            title: 'The #1 Local Model Fine-Tuning Mistake',
            hook: 'The single biggest mistake engineers make when training local models.',
            duration: '0:50',
            format: '9:16',
            description:
              'Why cranking up learning rates on LoRA adapters destroys foundational reasoning benchmarks.',
            script:
              'If you are fine-tuning Llama on your own data, stop turning your learning rate above 2e-4. Oversaturating rank adapters causes catastrophic forgetting in 3 epochs. Keep rank low and curate clean synthetic pairs instead.',
            tags: ['#LocalLLM', '#OpenSourceAI', '#FineTuning', '#MachineLearning'],
            status: 'ready',
          },
          {
            id: 'short_3',
            type: 'short',
            title: 'Inside an Attention Head',
            hook: 'Watch how an attention head actually reads this sentence.',
            duration: '0:38',
            format: '9:16',
            description:
              'Visualizing query, key, and value vectors in token self-attention.',
            script:
              'When an AI model reads "The animal didnt cross the street because it was too tired", how does it know what "it" refers to? Self-attention calculates dot products across 12,000 dimensions to connect "it" to "animal" in 2 milliseconds.',
            tags: ['#AttentionHeads', '#NeuralNets', '#TechExplained', '#AIConcepts'],
            status: 'ready',
          },
        ],
      },
    },
  },
];
