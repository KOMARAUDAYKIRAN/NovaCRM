FROM node:24-alpine AS web
WORKDIR /web
COPY frontend/ .
RUN npm install && npm run build
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /api
COPY backend/ .
RUN dotnet publish -c Release -o /out
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out .
COPY --from=web /web/dist ./wwwroot
USER $APP_UID
ENTRYPOINT ["dotnet","NovaCRM.dll"]
