/**
 * Build a hierarchical category tree from a flat array of categories.
 */
export function buildCategoryTree(categories = []) {
  const nodeMap = new Map();
  categories.forEach((cat) => {
    nodeMap.set(String(cat._id), { ...cat, children: [] });
  });

  const roots = [];
  nodeMap.forEach((node) => {
    const rawParent = node.parentId?._id || node.parentId || null;
    const parentKey = rawParent ? String(rawParent) : null;
    if (parentKey && parentKey !== String(node._id) && nodeMap.has(parentKey)) {
      nodeMap.get(parentKey).children.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortRecursive = (nodes) => {
    nodes.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
    nodes.forEach((n) => sortRecursive(n.children));
  };
  sortRecursive(roots);

  return roots;
}

/**
 * Flatten a category tree into depth-annotated items for tree tables/lists.
 */
export function flattenCategoryTree(nodes = [], depth = 0, parentPath = '') {
  const result = [];
  nodes.forEach((node) => {
    const pathLabel = parentPath ? `${parentPath} › ${node.name}` : node.name;
    result.push({
      ...node,
      depth,
      pathLabel,
      hasChildren: Array.isArray(node.children) && node.children.length > 0,
    });
    if (node.children?.length > 0) {
      result.push(...flattenCategoryTree(node.children, depth + 1, pathLabel));
    }
  });
  return result;
}

/**
 * Collect all descendant category IDs for a given category ID
 * (used to prevent circular parent selection).
 */
export function getDescendantCategoryIds(categories = [], rootId) {
  if (!rootId) return new Set();
  const tree = buildCategoryTree(categories);
  const collected = new Set();

  const walkCollect = (node) => {
    collected.add(String(node._id));
    (node.children || []).forEach(walkCollect);
  };

  const findAndCollect = (nodes) => {
    for (const node of nodes) {
      if (String(node._id) === String(rootId)) {
        walkCollect(node);
        return true;
      }
      if (node.children?.length && findAndCollect(node.children)) {
        return true;
      }
    }
    return false;
  };

  findAndCollect(tree);
  return collected;
}
