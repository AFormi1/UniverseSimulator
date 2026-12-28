using Microsoft.AspNetCore.ResponseCompression;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddResponseCompression(options =>
    options.MimeTypes = [.. ResponseCompressionDefaults.MimeTypes, "application/manifest+json", "image/svg+xml"]);

var app = builder.Build();

// nginx passes the URL path on unchanged, e.g. /universe/
app.UsePathBase(app.Configuration["PATH_BASE"]);
app.UseResponseCompression();
app.UseDefaultFiles();
app.UseStaticFiles(new StaticFileOptions
{
    OnPrepareResponse = context =>
    {
        // Vite puts a hash into the names in assets/, so a changed file always has a new name.
        var isHashedFile = context.Context.Request.Path.StartsWithSegments("/assets");
        context.Context.Response.Headers.CacheControl = isHashedFile ? "public, max-age=31536000, immutable" : "no-cache";
    },
});

app.Run();
