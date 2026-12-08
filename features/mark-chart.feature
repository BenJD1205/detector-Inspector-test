Feature: Generate a chart from the outdoor record progression table

  Scenario: Extract and plot only the Mark column
    Given the Wikipedia page has Indoor and Outdoor record tables
    When the program reads the Outdoor table
    Then it extracts each Mark value in metres
    And it returns a PNG chart without using the other columns
