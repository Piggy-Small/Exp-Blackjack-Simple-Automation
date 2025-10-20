from crewai_tools import BaseTool
from typing import Type
from pydantic import BaseModel, Field


class MathToolInput(BaseModel):
    """Input schema for MathTool."""
    expression: str = Field(..., description="Mathematical expression to evaluate (e.g., '2 + 2', '10 - 5', '3 * 4', '15 / 3')")


class MathTool(BaseTool):
    name: str = "Math Calculator"
    description: str = (
        "A tool for performing basic mathematical calculations. "
        "Supports addition (+), subtraction (-), multiplication (*), and division (/). "
        "Useful for tracking scores, calculating point totals, and performing arithmetic operations."
    )
    args_schema: Type[BaseModel] = MathToolInput

    def _run(self, expression: str) -> str:
        """
        Execute a mathematical expression and return the result.
        
        Args:
            expression: A string containing a mathematical expression
            
        Returns:
            The result of the calculation as a string
        """
        try:
            # Clean the expression
            expression = expression.strip()
            
            # Evaluate the expression safely
            # Only allow basic math operations
            allowed_chars = set('0123456789+-*/() .')
            if not all(c in allowed_chars for c in expression):
                return f"Error: Expression contains invalid characters. Only numbers and operators (+, -, *, /) are allowed."
            
            # Evaluate and return result
            result = eval(expression)
            return f"The result of {expression} is {result}"
            
        except ZeroDivisionError:
            return "Error: Division by zero is not allowed."
        except SyntaxError:
            return f"Error: Invalid mathematical expression '{expression}'. Please check the syntax."
        except Exception as e:
            return f"Error calculating '{expression}': {str(e)}"
