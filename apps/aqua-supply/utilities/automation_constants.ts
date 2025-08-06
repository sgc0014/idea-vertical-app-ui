export const NODE_FAMILIES = {
  TRIGGER: 'trigger',
  ACTION: 'action',
};

export const NODE_TYPES = {
  ROUTER: 'router',
  ITERATE: 'iterate',
  PROMPT: 'prompt',
  PATH: 'path',
  TEXT: 'text',
};

export const PROMPT_NODES = ['Text Input', 'Static Prompt', 'AI Prompt', 'Agent'];

export const MANIFEST_NODE_FAMILIES = {
  TRIGGER: 'Trigger Nodes',
  ACTION: 'Action Nodes',
} as const;
