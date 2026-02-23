using PostgresExplainVisualizer.Services;

var builder = WebApplication.CreateBuilder(args);

// Добавляем сервисы
builder.Services.AddControllersWithViews();

// Регистрируем собственные сервисы
builder.Services.AddSingleton<IPlanParser, PlanParser>();
builder.Services.AddSingleton<IPlanAnalyzer, PlanAnalyzer>();

var app = builder.Build();

// Конфигурация middleware
if (!app.Environment.IsDevelopment())
{
    app.UseExceptionHandler("/Plan/Error");
    app.UseHsts();
}

app.UseHttpsRedirection();
app.UseStaticFiles();
app.UseRouting();

app.MapControllerRoute(
    name: "default",
    pattern: "{controller=Plan}/{action=Index}/{id?}");

app.Run();