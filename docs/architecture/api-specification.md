# API Specification

## REST API Specification

```yaml
openapi: 3.0.0
info:
  title: Simple API Endpoint Manager
  version: 1.0.0
  description: API for managing and executing Playwright-based endpoints
servers:
  - url: http://localhost:3000/api
    description: Development server
  - url: https://api.endpoint-manager.com/api
    description: Production server

paths:
  /endpoints:
    get:
      summary: List all endpoints
      parameters:
        - name: page
          in: query
          schema:
            type: integer
            default: 1
        - name: pageSize
          in: query
          schema:
            type: integer
            default: 20
            maximum: 100
      responses:
        200:
          description: Paginated list of endpoints
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/PaginatedEndpoints'
    
    post:
      summary: Create new endpoint
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/CreateEndpoint'
      responses:
        201:
          description: Endpoint created
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Endpoint'
  
  /endpoints/{id}:
    get:
      summary: Get single endpoint
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
            format: uuid
      responses:
        200:
          description: Endpoint details
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/EndpointDetail'
    
    put:
      summary: Update endpoint
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/UpdateEndpoint'
      responses:
        200:
          description: Endpoint updated
    
    delete:
      summary: Delete endpoint
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: string
      responses:
        200:
          description: Endpoint deleted
  
  /execute/{path}:
    get:
      summary: Execute endpoint (GET)
      parameters:
        - name: path
          in: path
          required: true
          schema:
            type: string
      responses:
        200:
          description: Execution result
    
    post:
      summary: Execute endpoint (POST)
      parameters:
        - name: path
          in: path
          required: true
          schema:
            type: string
      requestBody:
        content:
          application/json:
            schema:
              type: object
      responses:
        200:
          description: Execution result

components:
  schemas:
    Endpoint:
      type: object
      properties:
        id:
          type: string
          format: uuid
        path:
          type: string
          pattern: '^/api/[a-z0-9\-/]+$'
        method:
          type: string
          enum: [GET, POST, PUT, DELETE, PATCH]
        name:
          type: string
          minLength: 1
          maxLength: 255
        isActive:
          type: boolean
```
