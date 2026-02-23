using Microsoft.AspNetCore.Mvc;
using PostgresExplainVisualizer.Services;
using PostgresExplainVisualizer.Models;
using System.Text.Json;

namespace PostgresExplainVisualizer.Controllers;

public class PlanController : Controller
{
    private readonly IPlanParser _parser;
    private readonly IPlanAnalyzer _analyzer;
    private readonly ILogger<PlanController> _logger;

    public PlanController(
        IPlanParser parser, 
        IPlanAnalyzer analyzer,
        ILogger<PlanController> logger)
    {
        _parser = parser;
        _analyzer = analyzer;
        _logger = logger;
    }

    public IActionResult Index()
    {
        return View();
    }

    [HttpPost]
    public IActionResult Parse([FromBody] PlanInputModel input)
    {
        try
        {
            _logger.LogInformation("Получен запрос на парсинг плана");
            
            if (input?.Json == null)
            {
                return BadRequest(new { error = "JSON не предоставлен" });
            }

            var plan = _parser.Parse(input.Json);
            
            if (plan?.Root == null)
            {
                return BadRequest(new { error = "Не удалось распарсить план" });
            }

            var issues = _analyzer.Analyze(plan);
            
            var result = new
            {
                Root = ConvertToD3Format(plan.Root),
                Summary = new
                {
                    PlanningTime = plan.PlanningTime,
                    ExecutionTime = plan.ExecutionTime,
                    TotalCost = plan.Root?.TotalCost,
                    MaxRows = GetMaxRows(plan.Root),
                    PlanningBlocks = plan.Planning != null ? new
                    {
                        SharedHit = plan.Planning.SharedHitBlocks,
                        SharedRead = plan.Planning.SharedReadBlocks
                    } : null
                },
                Issues = issues
            };

            return Json(result);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to parse plan");
            return BadRequest(new { error = ex.Message, details = ex.InnerException?.Message });
        }
    }

    private object ConvertToD3Format(PlanNode node)
    {
        if (node == null) return null;

        var children = new List<object>();
        
        if (node.Children != null)
        {
            foreach (var child in node.Children)
            {
                var converted = ConvertToD3Format(child);
                if (converted != null)
                    children.Add(converted);
            }
        }

        return new
        {
            name = node.NodeType ?? "Unknown",
            details = new
            {
                relation = node.RelationName,
                index = node.IndexName,
                alias = node.Alias,
                schema = node.Schema,
                condition = node.IndexCondition ?? node.Filter ?? node.HashCondition ?? node.JoinFilter,
                joinType = node.JoinType,
                hashCond = node.HashCondition,
                rows = new { planned = node.PlanRows, actual = node.ActualRows },
                cost = new { startup = node.StartupCost, total = node.TotalCost },
                time = new { startup = node.ActualStartupTime, total = node.ActualTotalTime },
                width = node.PlanWidth,
                loops = node.ActualLoops,
                buffers = new
                {
                    sharedHit = node.SharedHitBlocks,
                    sharedRead = node.SharedReadBlocks,
                    tempRead = node.TempReadBlocks,
                    tempWritten = node.TempWrittenBlocks
                },
                hashInfo = node.HashBuckets != null ? new
                {
                    buckets = node.HashBuckets,
                    batches = node.HashBatches,
                    peakMemory = node.PeakMemoryUsage
                } : null,
                outputColumns = node.OutputColumns
            },
            metrics = new
            {
                duration = node.GetDuration(),
                rowAccuracy = node.GetRowEstimateAccuracy(),
                isSlow = (node.ActualTotalTime ?? 0) > 100,
                isInaccurate = node.GetRowEstimateAccuracy() < 0.5 || node.GetRowEstimateAccuracy() > 2,
                isSequentialScan = node.NodeType == "Seq Scan",
                isHashJoin = node.NodeType?.Contains("Hash") == true
            },
            children = children.Any() ? children : null
        };
    }

    private long GetMaxRows(PlanNode node)
    {
        if (node == null) return 0;
        var max = node.PlanRows;
        if (node.Children != null)
        {
            foreach (var child in node.Children)
            {
                max = Math.Max(max, GetMaxRows(child));
            }
        }
        return max;
    }
}

public class PlanInputModel
{
    public string Json { get; set; }
}