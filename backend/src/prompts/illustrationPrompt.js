export function buildIllustrationPrompt({ objectName, step, totalSteps, components }) {
  const componentList = components
    .slice(0, 24)
    .map((part) => `${part.name} (visible count ${part.quantityVisible})`)
    .join('; ')

  const last =
    step.number === totalSteps
      ? 'This is the last step: the drawing may match the assembled photo, but only after the action in this step is complete.'
      : 'This is not the last step: do not draw the fully assembled object. Show only the parts that should already be joined after this step, plus the pieces being attached now.'

  return `Create a single centered technical drawing of the object only. Fill most of the frame with the furniture or parts.

You are given reference photos: first the unassembled parts, then the fully assembled object. If a third image is present, it is the previous step drawing — continue from that stage, do not restart from loose parts unless this is step 1.

Match materials, color, and part shapes from the photos. The drawing must show the same object as the photos, at the stage described below.

${last}

Show the intended movement or attachment with simple arrows only, no words on the arrows.

IMPORTANT: The image must be a picture of the object on a plain white background. Do not create a two-column layout. Do not draw a caption panel, sidebar, instruction card, title, "Step 1 of 4", or any other writing. No letters, numbers, labels, or watermarks except part codes that are already stamped on the photographed wood. Draw without relying on small embedded text. SnapGuide will print the instructions under the image in HTML, so never paint those sentences into the picture.

Object: ${objectName}
This is Step ${step.number} of ${totalSteps} (do not write that in the image): ${step.title}
Draw this action (do not write these words): ${step.instruction}
Evidence for this step: ${step.evidenceSummary}
Visible components that may appear: ${componentList || 'only components visible in the photograph'}
Do not add unsupported components. Do not draw fasteners, tools, or parts that were not listed as visible.`
}
