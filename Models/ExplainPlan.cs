using System.Text.Json.Serialization;

namespace PostgresExplainVisualizer.Models;

public class ExplainPlan
{
    [JsonPropertyName("Plan")]
    public PlanNode Root { get; set; }
    
    [JsonPropertyName("Planning Time")]
    public double? PlanningTime { get; set; }
    
    [JsonPropertyName("Execution Time")]
    public double? ExecutionTime { get; set; }
    
    [JsonPropertyName("Planning")]
    public PlanningInfo Planning { get; set; }
    
    [JsonPropertyName("Triggers")]
    public List<object> Triggers { get; set; } = new();
}

public class PlanningInfo
{
    [JsonPropertyName("Shared Hit Blocks")]
    public int SharedHitBlocks { get; set; }
    
    [JsonPropertyName("Shared Read Blocks")]
    public int SharedReadBlocks { get; set; }
    
    [JsonPropertyName("Shared Dirtied Blocks")]
    public int SharedDirtiedBlocks { get; set; }
    
    [JsonPropertyName("Shared Written Blocks")]
    public int SharedWrittenBlocks { get; set; }
    
    [JsonPropertyName("Local Hit Blocks")]
    public int LocalHitBlocks { get; set; }
    
    [JsonPropertyName("Local Read Blocks")]
    public int LocalReadBlocks { get; set; }
    
    [JsonPropertyName("Local Dirtied Blocks")]
    public int LocalDirtiedBlocks { get; set; }
    
    [JsonPropertyName("Local Written Blocks")]
    public int LocalWrittenBlocks { get; set; }
    
    [JsonPropertyName("Temp Read Blocks")]
    public int TempReadBlocks { get; set; }
    
    [JsonPropertyName("Temp Written Blocks")]
    public int TempWrittenBlocks { get; set; }
}

public class Trigger
{
    [JsonPropertyName("Trigger Name")]
    public string Name { get; set; }
    
    [JsonPropertyName("Time")]
    public double Time { get; set; }
}