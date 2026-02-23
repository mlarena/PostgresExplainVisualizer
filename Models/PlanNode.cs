using System.Text.Json.Serialization;

namespace PostgresExplainVisualizer.Models;

public class PlanNode
{
    [JsonPropertyName("Node Type")]
    public string NodeType { get; set; }
    
    [JsonPropertyName("Parent Relationship")]
    public string ParentRelationship { get; set; }
    
    [JsonPropertyName("Parallel Aware")]
    public bool ParallelAware { get; set; }
    
    [JsonPropertyName("Async Capable")]
    public bool AsyncCapable { get; set; }
    
    [JsonPropertyName("Startup Cost")]
    public double StartupCost { get; set; }
    
    [JsonPropertyName("Total Cost")]
    public double TotalCost { get; set; }
    
    [JsonPropertyName("Plan Rows")]
    public long PlanRows { get; set; }
    
    [JsonPropertyName("Plan Width")]
    public int PlanWidth { get; set; }
    
    [JsonPropertyName("Actual Startup Time")]
    public double? ActualStartupTime { get; set; }
    
    [JsonPropertyName("Actual Total Time")]
    public double? ActualTotalTime { get; set; }
    
    [JsonPropertyName("Actual Rows")]
    public double? ActualRows { get; set; }
    
    [JsonPropertyName("Actual Loops")]
    public int? ActualLoops { get; set; }
    
    [JsonPropertyName("Disabled")]
    public bool Disabled { get; set; }
    
    [JsonPropertyName("Join Type")]
    public string JoinType { get; set; }
    
    [JsonPropertyName("Inner Unique")]
    public bool? InnerUnique { get; set; }
    
    [JsonPropertyName("Hash Cond")]
    public string HashCondition { get; set; }
    
    [JsonPropertyName("Index Name")]
    public string IndexName { get; set; }
    
    [JsonPropertyName("Relation Name")]
    public string RelationName { get; set; }
    
    [JsonPropertyName("Schema")]
    public string Schema { get; set; } = "public";
    
    [JsonPropertyName("Alias")]
    public string Alias { get; set; }
    
    [JsonPropertyName("Filter")]
    public string Filter { get; set; }
    
    [JsonPropertyName("Index Cond")]
    public string IndexCondition { get; set; }
    
    [JsonPropertyName("Join Filter")]
    public string JoinFilter { get; set; }
    
    [JsonPropertyName("Recheck Cond")]
    public string RecheckCondition { get; set; }
    
    [JsonPropertyName("Sort Key")]
    public List<string> SortKeys { get; set; } = new();
    
    [JsonPropertyName("Sort Method")]
    public string SortMethod { get; set; }
    
    [JsonPropertyName("Sort Space Used")]
    public int? SortSpaceUsed { get; set; }
    
    [JsonPropertyName("Sort Space Type")]
    public string SortSpaceType { get; set; }
    
    [JsonPropertyName("Rows Removed by Filter")]
    public long? RowsRemovedByFilter { get; set; }
    
    [JsonPropertyName("Rows Removed by Index Recheck")]
    public long? RowsRemovedByIndexRecheck { get; set; }
    
    [JsonPropertyName("Hash Buckets")]
    public int? HashBuckets { get; set; }
    
    [JsonPropertyName("Original Hash Buckets")]
    public int? OriginalHashBuckets { get; set; }
    
    [JsonPropertyName("Hash Batches")]
    public int? HashBatches { get; set; }
    
    [JsonPropertyName("Original Hash Batches")]
    public int? OriginalHashBatches { get; set; }
    
    [JsonPropertyName("Peak Memory Usage")]
    public int? PeakMemoryUsage { get; set; }
    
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
    
    [JsonPropertyName("Output")]
    public List<string> OutputColumns { get; set; } = new();
    
    [JsonPropertyName("Plans")]
    public List<PlanNode> Children { get; set; } = new();

    public double GetDuration() => ActualTotalTime ?? TotalCost;
    
    public double GetRowEstimateAccuracy() => 
        ActualRows.HasValue && PlanRows > 0 
            ? ActualRows.Value / PlanRows 
            : 1.0;
}