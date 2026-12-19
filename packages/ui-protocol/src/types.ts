export type TreeNode = TreeControllerNode | TreeDisplayNode;

/**
 * TreeNode inside the inspected page, connected to an game entity or a property of an entity
 */
export type TreeControllerNode = {
  sync?: (patch: TreePatch) => void;
  setValue?: (value: TreeValue) => void;
  events?: Record<
    string,
    TreeEventHandler | [TreeEventHandler, TreeEventOptions]
  >;
  slots?: Record<string, TreeControllerNode[]>;
};
/**
 * TreeNode inside DevTools, connected to a (Svelte) Component
 */
export type TreeDisplayNode = TreeDisplayContainerNode | TreeDisplayLeafNode;
export type TreeDisplayLeafNode = {
  readonly path: TreePath;
  setProps(props: TreeObjectValue): void;
  setProp(prop: string, value: TreeValue): void;
  setValue?: (value: TreeValue) => void;
};
export type TreeDisplayContainerNode = {
  readonly path: TreePath;
  setProps(props: TreeObjectValue): void;
  setProp(prop: string, value: TreeValue): void;
  setValue?: (value: TreeValue) => void;
  slots: Record<string, TreeDisplayNode[]>;
  createNode(
    slot: string,
    index: number,
    init: TreePatchInitDto,
  ): TreeDisplayNode;
  truncate(slot: string, length: number | null): void;
  setError?: (message?: string) => void;
};

export type TreeEvent = { path: TreePath; type: string; args: TreeValue[] };

// JSON-compatible type & undefined
export type TreeValue =
  | undefined
  | null
  | boolean
  | number
  | string
  | TreeArrayValue
  | TreeObjectValue;
export type TreeObjectValue = {
  [key: string]: TreeValue;
};
type TreeArrayValue = TreeValue[];
/**
 * By default, an event syncs the node it fired on.
 * Return a number from the handler to expands the scope: 1 = parent, 2 = grandparent, etc.
 */
export type TreeEventHandler = (
  this: TreeControllerNode,
  ...args: TreeValue[]
) => number | void;

/**
 * A path into the tree structure bases on depth & index.
 *
 * Example:
 *  root
 *  |- container1
 *  |  |- child1
 *  |  |- child2
 *  |- container2
 *
 * root       = []
 * child2     = [{ slot: "children", index: 0 }, { slot: "children", index: 2 }]
 * container2 = [{ slot: "children", index: 1 }]
 */
export type TreePath = { slot: string; index: number }[];

export type TreeEventOptions = {
  /**
   * Debounce in milliseconds.
   * Wait calling the handler until X milliseconds have passed, every event resets the timer.
   */
  debounce?: number;
  /**
   * Throttle in milliseconds
   * The event handler will be called at most once every X milliseconds.
   */
  throttle?: number;
};

export type TreeInit = {
  component: string;
  props?: TreeObjectValue;
  value?: TreeValue;
  getValue?: () => TreeValue; // when defined, is used to create initial value and is injected into the sync
  setValue?: (value: TreeValue) => void;
  slots?: Record<string, TreeInit[]>;
  children?: TreeInit[]; // alias for slots.children
  sync?: (patch: TreePatch) => void;
  events?: Record<
    string,
    TreeEventHandler | [TreeEventHandler, TreeEventOptions]
  >;
};
/**
 * Patch to create a new tree node
 */
export type TreePatchInitDto = {
  path: TreePath;
  component: string;
  props: TreeObjectValue;
  value?: TreeValue;
  setValue?: true;
  events?: ({ event: string } & TreeEventOptions)[];
  slots?: Record<string, TreePatchInitDto[]>;
};

/**
 * Patch data for an existing tree node
 */
export type TreePatchValueDto = {
  path: TreePath;
  value: TreeValue;
};
/**
 * Patch all props for updating an existing tree node
 */
type TreePatchPropsDto = {
  path: TreePath;
  values: TreeObjectValue;
};
/**
 * Patch subset of props in an existing tree node
 */
type TreePatchPartialPropDto = {
  path: TreePath;
  values: [prop: string, value?: TreeValue][];
};

type TreePatchErrorDto = {
  path: TreePath;
  message?: string;
};

type TreePatchTruncateDto = {
  path: TreePath;
  slot: string;
  length: number | null;
};

export type TreePatch = {
  props: TreeObjectValue;
  value?: TreeValue;
  replacements: (TreeInit & { slot?: string; index: number })[];
  appends: (TreeInit & { slot?: string })[];
  truncate: Record<string, number | null>;
};
export type TreePatchDto = {
  props: TreePatchPropsDto[];
  prop: TreePatchPartialPropDto[];
  value: TreePatchValueDto[];
  replacements: TreePatchInitDto[];
  appends: TreePatchInitDto[];
  truncates: TreePatchTruncateDto[];
  errors: TreePatchErrorDto[];
};

export type TreeLocation<T extends TreeNode> = {
  parent: T;
  slot: string;
  index: number;
};

export type BridgeFn = <T>(code: string) => Promise<T>;

/**
 * A connection is used by a Sender (DisplayTree) to communicate with a receiver (ControllerTree).
 *
 * The sender must display the UI that is requested by the receiver.
 * The receiver cannot start a conversation, but has synchronous access to the actual javascript objects.
 * The receiver is in control of "what" will be displayed by the sender, but is not responsible for displaying the ui.
 * The receivers responsibility is to respond to syncs & events from the sender and respond with updates to the tree.
 */
export type Connection = {
  /**
   * Send values to existing nodes.
   */
  set: (values: TreePatchValueDto[]) => Promise<TreePatchDto>;

  /**
   * Send values to existing nodes, dispatch an event to a node and update the tree based on the event response.
   */
  dispatchEvent: (
    values: TreePatchValueDto[],
    event: TreeEvent,
  ) => Promise<TreePatchDto>;

  /**
   * Send values to existing nodes & update part of the the tree.
   */
  sync: (values: TreePatchValueDto[], path: TreePath) => Promise<TreePatchDto>;
};

/**
 * The sender sends any pending data changes along with an event or sync.
 * This is because the tree can be out of sync after the event/sync.
 * Which minimizes the amount of errors and requests.
 */
export type Sender = {
  dispatchEvent: (
    node: TreeDisplayNode,
    event: string,
    ...args: TreeValue[]
  ) => Promise<void>;
  setValue: (node: TreeDisplayNode, value: TreeValue) => Promise<void>;
  reset: () => Promise<void>;
};
