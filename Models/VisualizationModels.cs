namespace PostgresExplainVisualizer.Models;

public class VisualizationData
{
    public NodeData Root { get; set; }
    public SummaryData Summary { get; set; }
    public List<PlanIssue> Issues { get; set; }
}

public class NodeData
{
    public string Name { get; set; }
    public NodeDetails Details { get; set; }
    public NodeMetrics Metrics { get; set; }
    public List<NodeData> Children { get; set; }
}

public class NodeDetails
{
    public string Relation { get; set; }
    public string Index { get; set; }
    public string Condition { get; set; }
    public RowInfo Rows { get; set; }
    public CostInfo Cost { get; set; }
    public TimeInfo Time { get; set; }
    public int Width { get; set; }
    public int? Loops { get; set; }
}

public class RowInfo
{
    public long Planned { get; set; }
    public long? Actual { get; set; }
}

public class CostInfo
{
    public double Startup { get; set; }
    public double Total { get; set; }
}

public class TimeInfo
{
    public double? Startup { get; set; }
    public double? Total { get; set; }
}

public class NodeMetrics
{
    public double Duration { get; set; }
    public double RowAccuracy { get; set; }
    public bool IsSlow { get; set; }
    public bool IsInaccurate { get; set; }
}

public class SummaryData
{
    public double? PlanningTime { get; set; }
    public double? ExecutionTime { get; set; }
    public double? TotalCost { get; set; }
    public long MaxRows { get; set; }
}

public class PlanIssue
{
    public string Severity { get; set; }
    public string NodeType { get; set; }
    public string Message { get; set; }
    public string Recommendation { get; set; }
}