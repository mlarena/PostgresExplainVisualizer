// Дополнительные layout-алгоритмы для D3.js

const TreeLayouts = {
    // Иерархический layout с настраиваемыми отступами
    hierarchical: (root, width, height) => {
        const layout = d3.tree()
            .size([height, width])
            .separation((a, b) => (a.parent == b.parent ? 1 : 2) / a.depth);
        return layout(root);
    },

    // Compact layout - компактное размещение
    compact: (root, width, height) => {
        const layout = d3.cluster()
            .size([height, width]);
        return layout(root);
    },

    // Radial layout - круговое размещение
    radial: (root, width, height) => {
        const radius = Math.min(width, height) / 2;
        const layout = d3.tree()
            .size([2 * Math.PI, radius])
            .separation((a, b) => (a.parent == b.parent ? 1 : 2) / a.depth);
        return layout(root);
    }
};