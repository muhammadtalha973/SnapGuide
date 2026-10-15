export function buildIllustrationPrompt({ objectName, step, totalSteps, components }) {
  const componentList = components
    .slice(0, 12)
    .map((part) => `${part.name} (visible count ${part.quantityVisible})`)
    .join('; ')

  return `Create a clear technical assembly illustration based on the supplied photograph and validated assembly step.

Preserve the identifiable appearance, approximate proportions, material, and color of the photographed object and its visible components.

Show the object at the correct stage of the assembly sequence. Represent the intended movement or attachment clearly, using only relationships supported by the validated assembly plan.

Use a clean white background, consistent visual style, uncluttered composition, and sufficient space for a step number and short caption.

Do not add unsupported components or invent hidden mechanical connections. Do not depict an uncertain action as established fact.

Return the illustration without relying on small embedded text for the step number, labels, or instructions. The application will render those elements programmatically.

Object: ${objectName}
Step ${step.number} of ${totalSteps}: ${step.title}
Visible action to show: ${step.instruction}
Evidence for this step: ${step.evidenceSummary}
Visible components that may appear: ${componentList || 'only components visible in the photograph'}
Do not draw fasteners, tools, or parts that were not listed as visible.`
}
