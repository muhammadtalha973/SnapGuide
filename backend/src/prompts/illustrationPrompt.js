export function buildIllustrationPrompt({ objectName, step, totalSteps, components, previousSteps = [] }) {
  const componentList = components
    .slice(0, 24)
    .map((part) => `${part.name} (visible count ${part.quantityVisible})`)
    .join('; ')

  const alreadyJoined = previousSteps.length
    ? `Already joined after earlier steps (keep these in the drawing): ${previousSteps
        .map((item) => `Step ${item.number}: ${item.title}`)
        .join('; ')}.`
    : 'This is the first join. Start from the parts in Image 1. Do not show the finished object yet.'

  const last =
    step.number === totalSteps
      ? 'This is the last step: after this join the drawing should match the assembled photo (Image 2).'
      : 'This is not the last step: do not draw the fully assembled object. Show only the sub-assembly that exists after this join.'

  return `Create a single centered IKEA-style technical drawing of THIS object only. Fill most of the frame with the furniture or parts.

You are given two reference photographs only:
- Image 1: unassembled parts (use this for part shapes, holes, grooves, and hardware)
- Image 2: the fully assembled object (use this for color, material, orientation, and which way is up)

Copy the photographed object. Same number of legs, panels, shelves, and holes you can see. Do not substitute a generic shelf, chair, or table.

${alreadyJoined}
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
