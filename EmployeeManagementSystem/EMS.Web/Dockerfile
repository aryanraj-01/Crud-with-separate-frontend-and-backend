FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS base
WORKDIR /app
EXPOSE 8080

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY ["EMS.Web/EMS.Web.csproj", "EMS.Web/"]
COPY ["EMS.Core/EMS.Core.csproj", "EMS.Core/"]
COPY ["EMS.Infrastructure/EMS.Infrastructure.csproj", "EMS.Infrastructure/"]

RUN dotnet restore "EMS.Web/EMS.Web.csproj"

COPY . .

WORKDIR "/src/EMS.Web"
RUN dotnet build "EMS.Web.csproj" -c Release -o /app/build

FROM build AS publish
RUN dotnet publish "EMS.Web.csproj" -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "EMS.Web.dll"]
