using AngularProject.Server.Handler;
using AngularProject.Server.Models;
using AngularProject.Server.Requirement;
using AngularProject.Server.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using AngularProject.Server.Hubs;

var builder = WebApplication.CreateBuilder(args);

//add db
builder.Services.AddDbContext<ProjectDbContext>(options =>
    options.UseSqlServer(builder.Configuration.GetConnectionString("DefaultConnection"))
);

// Add services to the container.
builder.Services.AddScoped<IUserService,  UserService>();
builder.Services.AddScoped<IStadiumService, StadiumService>();
builder.Services.AddScoped<ISeatService,  SeatService>();
builder.Services.AddScoped<IEventService, EventService>();

builder.Services.AddScoped<IPaiementService, PaiementService>();
builder.Services.AddScoped<IReservationService, ReservationService>();

builder.Services.AddSingleton<IAuthorizationHandler, IsAccountNotDisabledHandler>();
builder.Services.AddSingleton<IAuthorizationHandler, MinimumAgeHandler>();

builder.Services.AddHostedService<ReservationCleanupService>();

// Auth with JWT
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters()
    {
        ValidateActor = true, // identifier les parties
        ValidateAudience = true, // empecher les attaques par rejeu => un site ne peut pas rejouer un token sur un autre site
        ValidateLifetime = true, // limiter la durée de vie di token
        ValidateIssuerSigningKey = true, // demande l'utilisation de signature
        ValidIssuer = builder.Configuration["Jwt:Issuer"], // emetteur du token
        ValidAudience = builder.Configuration["Jwt:Audience"], // receveur du token
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"])), // récupérer la clé de chiffrement
        ClockSkew = TimeSpan.Zero // par défaut c'est 5 minutes. Il s'agit de l'écart de temps autorisé entre l'heure du client et celle du serveur

    };
});

//Policies / Strategies
builder.Services.AddAuthorization(options =>
{
    //Strategies simples
    options.AddPolicy("BossOnly", policy => policy.RequireClaim("Boss"));
    options.AddPolicy("SuperIT",  policy => policy.RequireClaim("Permission", "IT").RequireClaim("Boss"));
    options.AddPolicy("AutUsers", policy => policy.RequireAuthenticatedUser());
    options.AddPolicy("BobOnly", policy => policy.RequireUserName("Bob"));
    options.AddPolicy("Admin", policy => policy.RequireRole("Admin"));
    options.AddPolicy("Admin", policy => policy.RequireClaim("Role"));
});

//SignalR et Cors
/////////////////
builder.Services.AddSignalR();

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowAngular", policy =>
        policy.WithOrigins("http://localhost:4200")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials());
});
////////////////

builder.Services.AddControllers();

// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();

builder.Services.AddSwaggerGen(options =>
{
    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Name = "Authorization",
        Description = "Bearer Authentication with JWT Token",
        Type = SecuritySchemeType.Http

    });
    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Id = "Bearer",
                    Type = ReferenceType.SecurityScheme
                }
            },
            new List<string>()
        }
    });

});



var app = builder.Build();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();
app.UseCors("AllowAngular");
app.UseAuthentication(); // savoir à qui on a à faire
app.UseAuthorization(); // savoir ce qu'on peut faire 

app.MapControllers();
app.MapHub<ReservationHub>("/reservationHub");
app.Run();







