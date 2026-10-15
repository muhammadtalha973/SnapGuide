export const SAMPLE_GUIDE_NOTICE =
  'This is a static sample guide for frontend demonstration. It is not generated from your photo and is not a substitute for the manufacturer’s instructions.'

export const sampleGuide = {
  id: 'sample-wooden-chair',
  isSample: true,
  objectName: 'Wooden chair',
  title: 'Chair Assembly Guide',
  subtitle: 'Follow these steps to assemble your chair.',
  difficulty: 'Easy',
  sourcePhoto: '/images/unassembled-chair.jpg',
  sourcePhotoAlt: 'Unassembled wooden chair parts laid out on a table',
  finalImage: '/images/step-final-chair.jpg',
  finalImageAlt: 'Fully assembled light oak wooden chair with a gray cushion',
  completionNote: 'All set! Your chair is ready.',
  safetyNotice:
    'Always check AI-generated assembly instructions against the manufacturer’s manual, hardware list, and weight limits before you begin.',
  parts: [
    { id: 'seat', name: 'Seat panel', quantity: 1 },
    { id: 'backrest', name: 'Backrest panel', quantity: 1 },
    { id: 'legs', name: 'Legs', quantity: 4 },
    { id: 'screws', name: 'Screws', quantity: 8 },
    { id: 'allen', name: 'Allen key', quantity: 1 },
  ],
  steps: [
    {
      number: 1,
      title: 'Identify the parts',
      instruction: 'Lay everything out and confirm each part is present before you start.',
      image: '/images/step-identify-parts.jpg',
      imageAlt: 'Wooden chair parts arranged on a table for identification',
      callouts: [
        { x: '72%', y: '18%', rotate: 20 },
        { x: '22%', y: '58%', rotate: 200 },
      ],
    },
    {
      number: 2,
      title: 'Attach the legs',
      instruction: 'Turn the seat over and fasten each leg at a corner until it sits flush.',
      image: '/images/step-attach-legs.jpg',
      imageAlt: 'Wooden chair seat with legs being attached at each corner',
      callouts: [
        { x: '18%', y: '28%', rotate: 140 },
        { x: '76%', y: '24%', rotate: 40 },
      ],
      warning: 'Do not fully tighten the screws yet.',
    },
    {
      number: 3,
      title: 'Connect the backrest',
      instruction: 'Align the backrest with the rear legs and secure it evenly on both sides.',
      image: '/images/step-connect-backrest.jpg',
      imageAlt: 'Wooden chair with the backrest being connected to the rear legs',
      callouts: [
        { x: '48%', y: '8%', rotate: 0 },
        { x: '70%', y: '42%', rotate: 90 },
      ],
    },
    {
      number: 4,
      title: 'Tighten the fasteners',
      instruction: 'Use the Allen key to tighten every screw so the frame feels solid.',
      image: '/images/step-tighten-screws.jpg',
      imageAlt: 'Close-up of an Allen key tightening a screw in a wooden chair joint',
      callouts: [{ x: '62%', y: '22%', rotate: 35 }],
    },
    {
      number: 5,
      title: 'Inspect stability',
      instruction: 'Set the chair upright, check that it sits level, and confirm it is ready to use.',
      image: '/images/step-final-chair.jpg',
      imageAlt: 'Finished wooden chair standing upright after assembly',
      callouts: [{ x: '78%', y: '30%', rotate: 55 }],
    },
  ],
}
